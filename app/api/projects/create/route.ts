import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { canUseFeature, calculateCost, SUBSCRIPTION_PLANS } from '@/lib/subscription'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const url = formData.get('url') as string | null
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
    // V produkcii by toto malo byť queue systém (Redis Bull, AWS SQS, atď.)
    processProject(project.id).catch(console.error)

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
    await prisma.project.update({
      where: { id: projectId },
      data: { status: 'PROCESSING', progress: 10 },
    })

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
        requestBody.inputUrl = project.inputFile
        console.log(`[processProject] Using URL: ${project.inputFile}`)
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
      
      const controller = new AbortController()
      // Zvýšený timeout na 10 minút (600 sekúnd) pre dlhšie audio súbory
      // Whisper transcribe môže trvať dlho, zvlášť pre dlhšie súbory
      const timeoutId = setTimeout(() => controller.abort(), 600000) // 10 minút timeout
      
      console.log(`[processProject] Timeout set to 10 minutes (600 seconds)`)
      
      response = await fetch(`${backendUrl}/api/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      console.log(`[processProject] Backend responded with status: ${response.status}`)
    } catch (fetchError: any) {
      console.error(`[processProject] Fetch error:`, fetchError)
      // Ak fetch zlyhá (napr. backend nebeží)
      if (fetchError.name === 'AbortError') {
        throw new Error(`Backend API timeout. Backend možno spracováva dlhý súbor alebo nebeží. Skontrolujte backend konzolu.`)
      }
      if (fetchError.message?.includes('ECONNREFUSED') || fetchError.message?.includes('fetch failed') || fetchError.cause?.code === 'ECONNREFUSED') {
        throw new Error(`Backend API nie je dostupný na ${backendUrl}. Uistite sa, že backend beží. Spustite: cd backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000`)
      }
      throw new Error(`Chyba pri komunikácii s backendom: ${fetchError.message || fetchError.toString()}`)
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
    ])
  } catch (error) {
    console.error('Error processing project:', error)
    await prisma.project.update({
      where: { id: projectId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Neznáma chyba',
      },
    })
  }
}

