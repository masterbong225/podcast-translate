import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const language = searchParams.get('lang') || 'translated' // 'original' alebo 'translated'
    const format = searchParams.get('format') || 'srt' // 'srt' alebo 'text' (čistý text bez časových kódov)

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        transcript: true,
        transcriptLanguage: true,
        translatedText: true, // Pridať preložený text
        outputLanguage: true,
        userId: true,
        status: true,
        duration: true,
      },
    })

    if (!project) {
      return NextResponse.json({ error: 'Projekt nebol nájdený' }, { status: 404 })
    }

    // Kontrola, či projekt patrí používateľovi
    if (project.userId !== session.user.id) {
      return NextResponse.json({ error: 'Prístup zamietnutý' }, { status: 403 })
    }

    // Kontrola, či je projekt dokončený
    if (project.status !== 'COMPLETED') {
      return NextResponse.json(
        { error: 'Projekt ešte nie je dokončený' },
        { status: 400 }
      )
    }

    // Získať správny text podľa jazyka
    const text = language === 'original' ? project.transcript : project.translatedText
    
    if (!text) {
      if (language === 'translated') {
        return NextResponse.json(
          { error: 'Preložený text nie je dostupný. Projekt možno ešte nie je dokončený alebo preklad zlyhal.' },
          { status: 400 }
        )
      } else {
        return NextResponse.json(
          { error: 'Originálny transcript nie je dostupný.' },
          { status: 400 }
        )
      }
    }

    // Ak je formát 'text', vrátiť len čistý text bez časových kódov
    if (format === 'text' || format === 'plain') {
      const fileName = `project_${params.id}_${language === 'original' ? 'original' : 'translated'}.txt`
      return new NextResponse(text, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${fileName}"`,
        },
      })
    }

    // Generovať SRT súbor
    const srtContent = generateSRT(text, project.duration || 0)

    const fileName = `project_${params.id}_${language === 'original' ? 'original' : 'translated'}.srt`

    return new NextResponse(srtContent, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error) {
    console.error('Error generating subtitles:', error)
    return NextResponse.json(
      { error: 'Chyba pri generovaní titulkov' },
      { status: 500 }
    )
  }
}

function generateSRT(text: string, duration: number): string {
  // Jednoduchá implementácia - rozdeliť text na vety a vytvoriť SRT
  // V produkcii by sme mali použiť časové značky z transkripcie
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
  const segmentDuration = duration / sentences.length

  let srt = ''
  let currentTime = 0

  sentences.forEach((sentence, index) => {
    const startTime = formatSRTTime(currentTime)
    currentTime += segmentDuration
    const endTime = formatSRTTime(currentTime)

    srt += `${index + 1}\n`
    srt += `${startTime} --> ${endTime}\n`
    srt += `${sentence.trim()}\n\n`
  })

  return srt
}

function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  const milliseconds = Math.floor((seconds % 1) * 1000)

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(milliseconds).padStart(3, '0')}`
}

