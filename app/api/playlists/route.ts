import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/playlists
 * Získa všetky playlisty používateľa
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const playlists = await prisma.playlist.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        items: {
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
          orderBy: {
            order: 'asc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(playlists)
  } catch (error) {
    console.error('Error fetching playlists:', error)
    return NextResponse.json(
      { error: 'Chyba pri načítaní playlistov' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/playlists
 * Vytvorí nový playlist
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const body = await request.json()
    const { name, description, category } = body

    console.log('[POST /api/playlists] Request body:', { name, description, category })
    console.log('[POST /api/playlists] User ID:', session.user.id)

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Názov playlistu je povinný' },
        { status: 400 }
      )
    }

    console.log('[POST /api/playlists] Creating playlist...')
    
    const playlist = await prisma.playlist.create({
      data: {
        userId: session.user.id,
        name: name.trim(),
        description: description?.trim() || null,
        category: category?.trim() || null,
      },
      include: {
        items: {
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
        },
      },
    })

    return NextResponse.json(playlist)
  } catch (error: any) {
    console.error('Error creating playlist:', error)
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      meta: error?.meta,
      stack: error?.stack,
    })
    return NextResponse.json(
      { 
        error: 'Chyba pri vytváraní playlistu',
        details: error?.message || 'Neznáma chyba',
        code: error?.code,
      },
      { status: 500 }
    )
  }
}

