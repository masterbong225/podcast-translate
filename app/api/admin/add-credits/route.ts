import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Jednoduchý endpoint pre pridanie testovacích kredít
// V produkcii by toto malo byť chránené a len pre adminov
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const { credits = 10 } = await request.json()

    // Pridať kredity používateľovi
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        credits: {
          increment: credits,
        },
      },
      select: {
        credits: true,
        email: true,
      },
    })

    return NextResponse.json({
      message: `Pridaných ${credits} minút kredít`,
      credits: user.credits,
    })
  } catch (error) {
    console.error('Error adding credits:', error)
    return NextResponse.json(
      { error: 'Chyba pri pridávaní kredít' },
      { status: 500 }
    )
  }
}

