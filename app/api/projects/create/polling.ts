/**
 * Polling mechanizmus pre kontrolu dokončenia projektu
 * Kontroluje, či backend dokončil spracovanie aj po fetch chybe
 */

import { prisma } from '@/lib/prisma'
import { join } from 'path'
import { existsSync } from 'fs'
import { calculateCost } from '@/lib/subscription'

const POLLING_INTERVAL = 30000 // 30 sekúnd
const MAX_POLLING_ATTEMPTS = 240 // 2 hodiny (240 * 30s = 7200s = 120 min)

export async function startPollingForCompletion(
  projectId: string,
  requestBody: any
) {
  console.log(`[polling] Starting polling for project ${projectId}`)
  
  let attempts = 0
  
  const pollInterval = setInterval(async () => {
    attempts++
    console.log(`[polling] Attempt ${attempts}/${MAX_POLLING_ATTEMPTS} for project ${projectId}`)
    
    try {
      // 1. Skontrolovať, či backend beží (health check)
      const backendUrl = process.env.BACKEND_URL?.replace('localhost', '127.0.0.1') || 'http://127.0.0.1:8000'
      let backendHealthy = false
      
      try {
        const healthResponse = await fetch(`${backendUrl}/health`, {
          method: 'GET',
          signal: AbortSignal.timeout(5000), // 5 sekúnd timeout
        })
        backendHealthy = healthResponse.ok
      } catch (e) {
        console.log(`[polling] Backend health check failed: ${e}`)
        backendHealthy = false
      }
      
      // 2. Skontrolovať outputs zložku, či tam nie je súbor
      const outputsDir = join(process.cwd(), 'outputs')
      // Backend používa {projectId}_output.mp3 alebo {projectId}_dubbed.mp4
      const expectedAudioFile = `${projectId}_output.mp3`
      const expectedVideoFile = `${projectId}_dubbed.mp4`
      
      // Skúsiť aj alternatívne názvy
      const alternativeAudioFile = `${projectId}_translated.mp3`
      
      const audioFile = join(outputsDir, expectedAudioFile)
      const audioFileAlt = join(outputsDir, alternativeAudioFile)
      const videoFile = join(outputsDir, expectedVideoFile)
      
      // Skontrolovať oba možné názvy audio súborov
      const audioExists = existsSync(audioFile) || existsSync(audioFileAlt)
      const videoExists = existsSync(videoFile)
      
      // Zistiť, ktorý súbor skutočne existuje
      const actualAudioFile = existsSync(audioFile) ? expectedAudioFile : 
                             existsSync(audioFileAlt) ? alternativeAudioFile : null
      
      // 3. Ak backend beží a súbor existuje, skúsiť znovu zavolať backend alebo aktualizovať projekt
      if (backendHealthy && (audioExists || videoExists)) {
        console.log(`[polling] Backend beží a súbor existuje - skúšam dokončiť projekt`)
        
        // Skúsiť načítať výsledky z JSON súboru (ak existuje)
        let result: any = null
        const resultsFile = join(outputsDir, `${projectId}_results.json`)
        
        if (existsSync(resultsFile)) {
          try {
            const fs = require('fs')
            const resultsData = JSON.parse(fs.readFileSync(resultsFile, 'utf-8'))
            result = resultsData
            console.log(`[polling] Loaded results from file: ${resultsFile}`)
          } catch (e) {
            console.log(`[polling] Failed to load results from file: ${e}`)
          }
        }
        
        // Ak nemáme výsledky zo súboru, skúsiť znovu zavolať backend
        if (!result) {
          try {
            const response = await fetch(`${backendUrl}/api/process`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestBody),
              signal: AbortSignal.timeout(10000), // 10 sekúnd timeout
            })
            
            if (response.ok) {
              result = await response.json()
            }
          } catch (e) {
            console.log(`[polling] Backend call failed: ${e}`)
          }
        }
        
        // Ak máme výsledky (zo súboru alebo z backendu), finalizovať projekt
        if (result) {
          await finalizeProject(projectId, result)
          clearInterval(pollInterval)
          console.log(`[polling] Project ${projectId} completed successfully`)
          return
        }
        
        // Ak nemáme výsledky, ale súbor existuje, aktualizovať projekt manuálne (bez translatedText)
        console.log(`[polling] No results available, but file exists - updating project manually`)
        const project = await prisma.project.findUnique({
          where: { id: projectId },
          include: { user: true },
        })
        
        if (project && project.status !== 'COMPLETED') {
          const outputFile = actualAudioFile ? `outputs/${actualAudioFile}` : null
          const outputVideo = videoExists ? `outputs/${expectedVideoFile}` : null
          
          // Vypočítať kredity (odhad dĺžky z veľkosti súboru)
          const fileSize = project.fileSize || 0
          const estimatedDuration = fileSize > 0 ? (fileSize / 16000) : 0 // hrubý odhad
          
          const cost = calculateCost(estimatedDuration, project.user.subscriptionTier, project.user.credits)
          let newCredits = project.user.credits
          if (project.user.subscriptionTier !== 'ENTERPRISE') {
            newCredits = Math.max(0, project.user.credits - cost.creditsUsed)
          }
          
          await prisma.$transaction([
            prisma.project.update({
              where: { id: projectId },
              data: {
                status: 'COMPLETED',
                progress: 100,
                outputFile: outputFile,
                outputVideo: outputVideo,
                completedAt: new Date(),
              },
            }),
            prisma.user.update({
              where: { id: project.userId },
              data: { credits: newCredits },
            }),
            prisma.notification.create({
              data: {
                userId: project.userId,
                type: 'PROJECT_COMPLETED',
                title: 'Projekt dokončený',
                message: `Projekt "${project.name}" bol úspešne spracovaný a je pripravený na stiahnutie.`,
                projectId: projectId,
              },
            }),
          ])
          
          clearInterval(pollInterval)
          console.log(`[polling] Project ${projectId} marked as completed manually (without translatedText)`)
          return
        }
      }
      
      // 4. Ak sme dosiahli max pokusy, označiť ako FAILED len ak súbor neexistuje
      if (attempts >= MAX_POLLING_ATTEMPTS) {
        clearInterval(pollInterval)
        
        // Skontrolovať ešte raz, či súbor neexistuje
        if (!audioExists && !videoExists) {
          const project = await prisma.project.findUnique({
            where: { id: projectId },
            include: { user: true },
          })
          
          if (project && project.status !== 'COMPLETED') {
            await prisma.project.update({
              where: { id: projectId },
              data: {
                status: 'FAILED',
                errorMessage: 'Spracovanie nebolo dokončené v očakávanom čase. Backend možno padol alebo spracovanie trvalo príliš dlho.',
              },
            })
            
            if (project.user) {
              await prisma.notification.create({
                data: {
                  userId: project.userId,
                  type: 'PROJECT_FAILED',
                  title: 'Projekt zlyhal',
                  message: `Projekt "${project.name}" sa nepodarilo dokončiť v očakávanom čase.`,
                  projectId: projectId,
                },
              })
            }
          }
        }
        
        console.log(`[polling] Max attempts reached for project ${projectId}`)
      }
    } catch (error) {
      console.error(`[polling] Error during polling:`, error)
      // Pokračovať v polling aj pri chybe
    }
  }, POLLING_INTERVAL)
}

async function finalizeProject(projectId: string, result: any) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { user: true },
  })

  if (!project) {
    throw new Error('Projekt nebol nájdený')
  }

  const user = project.user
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
        message: `Projekt "${project.name}" bol úspešne spracovaný a je pripravený na stiahnutie.`,
        projectId: projectId,
      },
    }),
  ])
}

