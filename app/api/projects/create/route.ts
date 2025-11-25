import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { canUseFeature, calculateCost, SUBSCRIPTION_PLANS } from '@/lib/subscription'
import { startPollingForCompletion } from './polling'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    let url = formData.get('url') as string | null
    
    // Normalizovať URL ak existuje - opraviť nesprávne zakódované znaky
    if (url) {
      // Opraviť backslashes na forward slashes
      url = url.replace(/\\/g, '/')
      // Dekódovať URL ak je zakódovaná
      try {
        url = decodeURIComponent(url)
      } catch (e) {
        // Ak dekódovanie zlyhá, použiť pôvodnú URL
        console.warn('[create] Could not decode URL:', e)
      }
      console.log(`[create] Normalized URL: ${url}`)
    }
    
    const inputType = formData.get('inputType') as string
    const inputLanguage = formData.get('inputLanguage') as string
    const outputLanguage = formData.get('outputLanguage') as string
    const useVoiceClone = formData.get('useVoiceClone') === 'true'

    if (!file && !url) {
      return NextResponse.json({ error: 'Súbor alebo URL je povinný' }, { status: 400 })
    }

    // Načítať používateľa s jeho subscription informáciami
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        subscriptionTier: true,
        credits: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'Používateľ nebol nájdený' }, { status: 404 })
    }

    // Validácia: Kontrola, či môže používať voice clone
    if (useVoiceClone && !canUseFeature('voiceClone', user.subscriptionTier)) {
      return NextResponse.json(
        { error: 'Klonovanie hlasu je dostupné len pre PREMIUM a vyššie balíčky' },
        { status: 403 }
      )
    }

    // Validácia: Kontrola, či môže dabovať video
    const isVideo = file && file.type.startsWith('video/')
    if (isVideo && !canUseFeature('videoDubbing', user.subscriptionTier)) {
      return NextResponse.json(
        { error: 'Dabing videí je dostupný len pre PREMIUM a vyššie balíčky' },
        { status: 403 }
      )
    }

    // Poznámka: Skutočná kontrola kredít sa vykoná po spracovaní, keď poznáme dĺžku
    // Tu len varujeme, ak má používateľ 0 kredítov (okrem ENTERPRISE)
    // Pre FREE tier povolíme aspoň testovanie s minimálnymi kreditmi
    if (user.credits <= 0 && user.subscriptionTier !== 'ENTERPRISE' && user.subscriptionTier !== 'FREE') {
      return NextResponse.json(
        { error: 'Nemáte dostatok kredít. Prosím, zakúpte si predplatné alebo doplňte kredity.' },
        { status: 403 }
      )
    }
    
    // Pre FREE tier s 0 kreditmi, povolíme len veľmi krátke testy (max 1 minúta)
    if (user.credits <= 0 && user.subscriptionTier === 'FREE') {
      // Povolíme vytvorenie projektu, ale po spracovaní sa skontroluje dĺžka
      // Ak je súbor príliš dlhý, projekt zlyhá s jasnou správou
    }

    let filePath: string | null = null
    let fileSize: number | null = null

    if (file) {
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      
      const uploadsDir = join(process.cwd(), 'uploads')
      if (!existsSync(uploadsDir)) {
        await mkdir(uploadsDir, { recursive: true })
      }

      // Uložiť súbor s absolútnou cestou
      // Použiť rovnaký timestamp pre súbor aj pre databázu
      const timestamp = Date.now()
      const fileName = `${timestamp}-${file.name}`
      const absoluteFilePath = join(uploadsDir, fileName)
      await writeFile(absoluteFilePath, buffer)
      fileSize = buffer.length
      
      // Do databázy uložiť relatívnu cestu (uploads/filename)
      // Použiť presne rovnaký názov súboru
      filePath = `uploads/${fileName}`
      
      console.log(`[create] File saved: ${absoluteFilePath}`)
      console.log(`[create] File path in DB: ${filePath}`)
    }

    const project = await prisma.project.create({
      data: {
        userId: session.user.id,
        name: file ? file.name : `Projekt z ${url}`,
        inputType: inputType as any,
        inputFile: filePath || url,
        inputLanguage,
        outputLanguage,
        useVoiceClone,
        fileSize,
        status: 'PENDING',
      },
    })

    // Spustenie spracovania na pozadí (asynchronne)
    // Beží nezávisle - aj keď používateľ zavrie stránku, spracovanie pokračuje
    // V produkcii by toto malo byť queue systém (Redis Bull, AWS SQS, atď.)
    processProject(project.id).catch((error) => {
      console.error('[processProject] Background processing error:', error)
      // Chyba sa už spracuje v processProject funkcii
    })

    return NextResponse.json({ 
      projectId: project.id,
      message: 'Projekt bol vytvorený a spracovanie začalo'
    })
  } catch (error) {
    console.error('Error creating project:', error)
    return NextResponse.json(
      { error: 'Chyba pri vytváraní projektu' },
      { status: 500 }
    )
  }
}

async function processProject(projectId: string) {
  try {
    // Načítať projekt z databázy
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      throw new Error('Projekt nebol nájdený')
    }

    // Aktualizovať stav na PROCESSING
    // Toto sa deje hneď, aby používateľ videl, že spracovanie začalo
    await prisma.project.update({
      where: { id: projectId },
      data: { status: 'PROCESSING', progress: 5 },
    })
    
    console.log(`[processProject] Project ${projectId} marked as PROCESSING`)

    // Zavolať backend API pre spracovanie
    // Použiť 127.0.0.1 namiesto localhost pre lepšiu kompatibilitu s Next.js server-side fetch
    let backendUrl = process.env.BACKEND_URL || 'http://localhost:8000'
    backendUrl = backendUrl.replace('localhost', '127.0.0.1')
    
    console.log(`[processProject] Calling backend at: ${backendUrl}/api/process`)
    console.log(`[processProject] Project ID: ${project.id}`)
    
    // Zostaviť request body podľa toho, či je to súbor alebo URL
    const requestBody: any = {
      projectId: project.id,
      inputLanguage: project.inputLanguage,
      outputLanguage: project.outputLanguage,
      useVoiceClone: project.useVoiceClone,
    }

    if (project.inputFile) {
      // Ak je to URL (začína s http/https alebo je to YouTube/Spotify link)
      if (project.inputFile.startsWith('http') || 
          project.inputFile.includes('youtube.com') || 
          project.inputFile.includes('youtu.be') ||
          project.inputFile.includes('spotify.com') ||
          project.inputFile.includes('apple.com')) {
        // Opraviť URL - odstrániť nesprávne zakódované znaky
        let cleanUrl = project.inputFile
        // Opraviť backslashes na forward slashes
        cleanUrl = cleanUrl.replace(/\\/g, '/')
        // Dekódovať URL ak je zakódovaná
        try {
          cleanUrl = decodeURIComponent(cleanUrl)
        } catch (e) {
          // Ak dekódovanie zlyhá, použiť pôvodnú URL
          console.warn(`[processProject] Could not decode URL: ${e}`)
        }
        requestBody.inputUrl = cleanUrl
        console.log(`[processProject] Original URL: ${project.inputFile}`)
        console.log(`[processProject] Cleaned URL: ${cleanUrl}`)
      } else {
        // Lokálny súbor - konvertovať relatívnu cestu na absolútnu
        // project.inputFile môže byť buď relatívna (uploads/...) alebo už absolútna
        let absolutePath: string
        const inputFile = project.inputFile
        
        // Skontrolovať, či je cesta už absolútna
        if (inputFile.startsWith(process.cwd()) || 
            (process.platform === 'win32' && /^[A-Z]:[\\/]/.test(inputFile)) ||
            inputFile.startsWith('/')) {
          // Už je absolútna cesta - použiť tak ako je
          absolutePath = inputFile
        } else {
          // Relatívna cesta - konvertovať na absolútnu
          absolutePath = join(process.cwd(), inputFile)
        }
        
        // Normalizovať cestu (pre Windows backslashes -> forward slashes)
        absolutePath = absolutePath.replace(/\\/g, '/')
        
        // Skontrolovať existenciu súboru
        const fs = require('fs')
        const path = require('path')
        
        console.log(`[processProject] Checking file: ${absolutePath}`)
        console.log(`[processProject] File exists: ${fs.existsSync(absolutePath)}`)
        
        if (!fs.existsSync(absolutePath)) {
          console.error(`[processProject] File not found: ${absolutePath}`)
          
          // Skúsiť nájsť súbor podľa mena v uploads adresári
          const fileName = path.basename(absolutePath)
          const uploadsDir = join(process.cwd(), 'uploads')
          const possibleFile = join(uploadsDir, fileName).replace(/\\/g, '/')
          
          console.log(`[processProject] Trying: ${possibleFile}`)
          if (fs.existsSync(possibleFile)) {
            console.log(`[processProject] Found file: ${possibleFile}`)
            absolutePath = possibleFile
          } else {
            // Skúsiť nájsť súbor s podobným menom (iba timestamp sa líši)
            const filePattern = fileName.replace(/^\d+-/, '') // Odstrániť timestamp
            console.log(`[processProject] Searching for files ending with: ${filePattern}`)
            
            if (fs.existsSync(uploadsDir)) {
              const files = fs.readdirSync(uploadsDir)
              console.log(`[processProject] Files in uploads: ${files.slice(0, 5).join(', ')}...`)
              
              const matchingFile = files.find((f: string) => f.endsWith(filePattern))
              
              if (matchingFile) {
                const foundPath = join(uploadsDir, matchingFile).replace(/\\/g, '/')
                console.log(`[processProject] Found file with similar name: ${foundPath}`)
                absolutePath = foundPath
              } else {
                throw new Error(`Súbor nebol nájdený: ${absolutePath}. Skontrolujte, či súbor existuje v uploads adresári.`)
              }
            } else {
              throw new Error(`Uploads adresár neexistuje: ${uploadsDir}`)
            }
          }
        }
        
        // Skontrolovať existenciu ešte raz pred odoslaním
        if (!fs.existsSync(absolutePath)) {
          throw new Error(`Súbor stále neexistuje po opravách: ${absolutePath}`)
        }
        
        requestBody.inputFile = absolutePath
        console.log(`[processProject] Final file path: ${absolutePath}`)
        console.log(`[processProject] File exists: ${fs.existsSync(absolutePath)}`)
      }
    }

    let response: Response
    try {
      console.log(`[processProject] Sending request to backend...`)
      console.log(`[processProject] Request body: ${JSON.stringify(requestBody, null, 2)}`)
      
      // ODSTRÁNENÝ timeout - spracovanie môže trvať dlho (hodiny pre dlhé podcasty)
      // Backend teraz beží na pozadí a pokračuje aj keď frontend timeout
      console.log(`[processProject] Sending request to backend (no timeout - background processing)`)
      console.log(`[processProject] This may take a long time for long podcasts - processing continues in background`)
      
      response = await fetch(`${backendUrl}/api/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        // Odstránený signal - nech to beží bez timeoutu
      })
      console.log(`[processProject] Backend responded with status: ${response.status}`)
    } catch (fetchError: any) {
      console.error(`[processProject] Fetch error:`, fetchError)
      
      // Ak fetch zlyhá (napr. backend padol), NEOZNAČIŤ ako FAILED
      // Namiesto toho nechať projekt v PROCESSING a spustiť polling
      // Backend sa môže reštartovať a dokončiť spracovanie
      
      if (fetchError.name === 'AbortError') {
        console.log(`[processProject] Backend timeout - spustenie polling mechanizmu`)
        // Spustiť polling namiesto označenia ako FAILED
        startPollingForCompletion(projectId, requestBody)
        return // Neoznačiť ako FAILED, nechať v PROCESSING
      }
      
      if (fetchError.message?.includes('ECONNREFUSED') || fetchError.message?.includes('fetch failed') || fetchError.cause?.code === 'ECONNREFUSED') {
        console.log(`[processProject] Backend nie je dostupný - spustenie polling mechanizmu`)
        // Spustiť polling namiesto označenia ako FAILED
        startPollingForCompletion(projectId, requestBody)
        return // Neoznačiť ako FAILED, nechať v PROCESSING
      }
      
      // Pre ostatné chyby - skúsiť polling, ale ak to nie je komunikačná chyba, označiť ako FAILED
      console.log(`[processProject] Iná chyba - spustenie polling mechanizmu`)
      startPollingForCompletion(projectId, requestBody)
      return
    }

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Backend processing failed: ${errorText}`)
    }

    const result = await response.json()

    // Načítať používateľa pre odpočítanie kredít
    const projectWithUser = await prisma.project.findUnique({
      where: { id: projectId },
      include: { user: true },
    })

    if (!projectWithUser) {
      throw new Error('Projekt nebol nájdený')
    }

    const user = projectWithUser.user
    const duration = result.duration || 0

    // Vypočítať spotrebu kredít
    const cost = calculateCost(duration, user.subscriptionTier, user.credits)
    
    // Odpočítať kredity (ak nie je ENTERPRISE)
    let newCredits = user.credits
    if (user.subscriptionTier !== 'ENTERPRISE') {
      newCredits = Math.max(0, user.credits - cost.creditsUsed)
    }

    // Aktualizovať projekt s výsledkami a odpočítať kredity
    await prisma.$transaction([
      prisma.project.update({
        where: { id: projectId },
        data: {
          status: 'COMPLETED',
          progress: 100,
          transcript: result.transcript,
          transcriptLanguage: result.transcriptLanguage,
          translatedText: result.translatedText, // Uložiť preložený text
          outputFile: result.outputFile,
          outputVideo: result.outputVideo,
          duration: result.duration,
          completedAt: new Date(),
        },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          credits: newCredits,
        },
      }),
      // Vytvoriť notifikáciu o dokončení
      prisma.notification.create({
        data: {
          userId: user.id,
          type: 'PROJECT_COMPLETED',
          title: 'Projekt dokončený',
          message: `Projekt "${projectWithUser.name}" bol úspešne spracovaný a je pripravený na stiahnutie.`,
          projectId: projectId,
        },
      }),
    ])
  } catch (error) {
    console.error('Error processing project:', error)
    const errorMessage = error instanceof Error ? error.message : 'Neznáma chyba'
    
    // NEOZNAČIŤ ako FAILED, ak je to len komunikačná chyba
    // Polling mechanizmus už bol spustený vyššie
    // Označiť ako FAILED len ak to nie je komunikačná chyba
    const isCommunicationError = 
      errorMessage.includes('Backend API') ||
      errorMessage.includes('fetch failed') ||
      errorMessage.includes('ECONNREFUSED') ||
      errorMessage.includes('timeout')
    
    if (!isCommunicationError) {
      // Len skutočné chyby spracovania označiť ako FAILED
      await prisma.project.update({
        where: { id: projectId },
        data: {
          status: 'FAILED',
          errorMessage: errorMessage,
        },
      })
      
      // Vytvoriť notifikáciu o chybe
      try {
        const project = await prisma.project.findUnique({
          where: { id: projectId },
          select: { userId: true, name: true },
        })
        
        if (project) {
          await prisma.notification.create({
            data: {
              userId: project.userId,
              type: 'PROJECT_FAILED',
              title: 'Projekt zlyhal',
              message: `Projekt "${project.name}" sa nepodarilo spracovať: ${errorMessage}`,
              projectId: projectId,
            },
          })
        }
      } catch (notifError) {
        console.error('Error creating notification:', notifError)
      }
    } else {
      // Pre komunikačné chyby - polling už beží, len logovať
      console.log(`[processProject] Communication error - polling will handle completion`)
    }
  }
}

