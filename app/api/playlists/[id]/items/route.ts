import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * POST /api/playlists/[id]/items
 * Pridá projekt do playlistu
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const playlist = await prisma.playlist.findUnique({
      where: { id: params.id },
    })

    if (!playlist) {
      return NextResponse.json({ error: 'Playlist nebol nájdený' }, { status: 404 })
    }

    if (playlist.userId !== session.user.id) {
      return NextResponse.json({ error: 'Prístup zamietnutý' }, { status: 403 })
    }

    const { projectId } = await request.json()

    if (!projectId) {
      return NextResponse.json(
        { error: 'ID projektu je povinné' },
        { status: 400 }
      )
    }

    // Skontrolovať, či projekt existuje a patrí používateľovi
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      return NextResponse.json({ error: 'Projekt nebol nájdený' }, { status: 404 })
    }

    if (project.userId !== session.user.id) {
      return NextResponse.json({ error: 'Prístup zamietnutý' }, { status: 403 })
    }

    // Skontrolovať, či projekt už nie je v playliste
    const existingItem = await prisma.playlistItem.findUnique({
      where: {
        playlistId_projectId: {
          playlistId: params.id,
          projectId: projectId,
        },
      },
    })

    if (existingItem) {
      return NextResponse.json(
        { error: 'Projekt už je v playliste' },
        { status: 400 }
      )
    }

    // Zistiť aktuálny počet položiek pre určenie poradia
    const itemCount = await prisma.playlistItem.count({
      where: { playlistId: params.id },
    })

    // Pridať projekt do playlistu
    const item = await prisma.playlistItem.create({
      data: {
        playlistId: params.id,
        projectId: projectId,
        order: itemCount,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            outputFile: true,
            duration: true,
          },
        },
      },
    })

    return NextResponse.json(item)
  } catch (error: any) {
    console.error('Error adding item to playlist:', error)
    
    // Ak je to unique constraint error, projekt už je v playliste
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Projekt už je v playliste' },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Chyba pri pridávaní projektu do playlistu' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/playlists/[id]/items?projectId=xxx
 * Odstráni projekt z playlistu
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const playlist = await prisma.playlist.findUnique({
      where: { id: params.id },
    })

    if (!playlist) {
      return NextResponse.json({ error: 'Playlist nebol nájdený' }, { status: 404 })
    }

    if (playlist.userId !== session.user.id) {
      return NextResponse.json({ error: 'Prístup zamietnutý' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')

    if (!projectId) {
      return NextResponse.json(
        { error: 'ID projektu je povinné' },
        { status: 400 }
      )
    }

    await prisma.playlistItem.delete({
      where: {
        playlistId_projectId: {
          playlistId: params.id,
          projectId: projectId,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing item from playlist:', error)
    return NextResponse.json(
      { error: 'Chyba pri odstraňovaní projektu z playlistu' },
      { status: 500 }
    )
  }
}

