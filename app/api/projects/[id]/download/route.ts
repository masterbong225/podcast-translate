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

    const fileExtension = fileName.split('.').pop() || 'mp3'
    const contentType = 
      fileExtension === 'mp4' ? 'video/mp4' :
      fileExtension === 'mp3' ? 'audio/mpeg' :
      fileExtension === 'wav' ? 'audio/wav' :
      'application/octet-stream'

    // Podpora pre range requests (pre posúvanie v audio playere)
    const range = request.headers.get('range')
    const fileStats = await import('fs').then(fs => fs.promises.stat(filePath))
    const fileSize = fileStats.size

    if (range) {
      // Parse range header
      const parts = range.replace(/bytes=/, '').split('-')
      const start = parseInt(parts[0], 10)
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
      const chunksize = (end - start) + 1
      
      const fileBuffer = await readFile(filePath, { start, end })
      
      return new NextResponse(fileBuffer, {
        status: 206, // Partial Content
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize.toString(),
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    } else {
      // Full file download (ak je to download, nie stream)
      const download = request.headers.get('accept')?.includes('application/octet-stream') ||
                      request.headers.get('user-agent')?.includes('download')
      
      const fileBuffer = await readFile(filePath)
      
      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': download ? `attachment; filename="${fileName}"` : 'inline',
          'Content-Length': fileBuffer.length.toString(),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    }
  } catch (error) {
    console.error('Error downloading file:', error)
    return NextResponse.json(
      { error: 'Chyba pri sťahovaní súboru' },
      { status: 500 }
    )
  }
}

