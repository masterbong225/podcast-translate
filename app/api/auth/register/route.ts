import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email a heslo sú povinné' },
        { status: 400 }
      )
    }

    // Kontrola, či používateľ už existuje
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Používateľ s týmto emailom už existuje' },
        { status: 400 }
      )
    }

    // Hash hesla
    const hashedPassword = await bcrypt.hash(password, 10)

    // Vytvorenie používateľa s testovacími kreditmi (10 minút pre testovanie)
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        subscriptionTier: 'FREE',
        credits: 10, // 10 minút testovacích kredítov pre nových používateľov
      },
    })

    return NextResponse.json({
      message: 'Používateľ bol úspešne vytvorený',
      userId: user.id,
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Chyba pri registrácii' },
      { status: 500 }
    )
  }
}

