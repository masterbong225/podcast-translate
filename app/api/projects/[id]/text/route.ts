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

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        transcript: true,
        translatedText: true,
        transcriptLanguage: true,
        outputLanguage: true,
        userId: true,
        status: true,
        name: true,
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
    const textLanguage = language === 'original' ? project.transcriptLanguage : project.outputLanguage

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

    return NextResponse.json({
      text,
      language: textLanguage,
      projectName: project.name,
    })
  } catch (error) {
    console.error('Error fetching project text:', error)
    return NextResponse.json(
      { error: 'Chyba pri načítaní textu' },
      { status: 500 }
    )
  }
}

