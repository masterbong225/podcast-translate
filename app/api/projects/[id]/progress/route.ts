import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * API endpoint pre aktualizáciu progress projektu
 * Backend môže volať tento endpoint po každom kroku spracovania
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { progress, status } = await request.json()

    // Validácia progress (0-100)
    if (typeof progress !== 'number' || progress < 0 || progress > 100) {
      return NextResponse.json(
        { error: 'Neplatný progress. Musí byť číslo medzi 0 a 100.' },
        { status: 400 }
      )
    }

    // Aktualizovať progress v databáze
    const project = await prisma.project.update({
      where: { id: params.id },
      data: {
        progress: Math.round(progress),
        ...(status && { status }),
      },
      select: {
        id: true,
        progress: true,
        status: true,
      },
    })

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        progress: project.progress,
        status: project.status,
      },
    })
  } catch (error) {
    console.error('Error updating project progress:', error)
    return NextResponse.json(
      { error: 'Chyba pri aktualizácii progress' },
      { status: 500 }
    )
  }
}

