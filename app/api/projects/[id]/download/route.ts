import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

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
    const type = searchParams.get('type') || 'audio' // 'audio' alebo 'video'

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        outputFile: true,
        outputVideo: true,
        userId: true,
        status: true,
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

    let filePath: string | null = null
    let fileName: string

    if (type === 'video' && project.outputVideo) {
      filePath = project.outputVideo
      fileName = `project_${params.id}_dubbed.mp4`
    } else if (project.outputFile) {
      filePath = project.outputFile
      fileName = `project_${params.id}_translated.mp3`
    } else {
      return NextResponse.json(
        { error: 'Súbor nebol nájdený' },
        { status: 404 }
      )
    }

    // Ak je to relatívna cesta, skúsiť nájsť súbor
    if (!existsSync(filePath)) {
      // Skúsiť v outputs adresári
      const outputsPath = join(process.cwd(), 'outputs', filePath.split('/').pop() || fileName)
      if (existsSync(outputsPath)) {
        filePath = outputsPath
      } else {
        return NextResponse.json(
          { error: 'Súbor nebol nájdený na serveri' },
          { status: 404 }
        )
      }
    }

    const fileBuffer = await readFile(filePath)
    const fileExtension = fileName.split('.').pop() || 'mp3'
    const contentType = 
      fileExtension === 'mp4' ? 'video/mp4' :
      fileExtension === 'mp3' ? 'audio/mpeg' :
      fileExtension === 'wav' ? 'audio/wav' :
      'application/octet-stream'

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': fileBuffer.length.toString(),
      },
    })
  } catch (error) {
    console.error('Error downloading file:', error)
    return NextResponse.json(
      { error: 'Chyba pri sťahovaní súboru' },
      { status: 500 }
    )
  }
}

