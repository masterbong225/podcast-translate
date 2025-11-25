import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    // TODO: Skontrolovať admin práva
    // if (!session.user.isAdmin) {
    //   return NextResponse.json({ error: 'Nemáte oprávnenie' }, { status: 403 })
    // }

    const [
      totalUsers,
      totalRevenue,
      activeProjects,
      completedProjects,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.payment.aggregate({
        where: { status: 'completed' },
        _sum: { amount: true },
      }),
      prisma.project.count({
        where: { status: 'PROCESSING' },
      }),
      prisma.project.count({
        where: { status: 'COMPLETED' },
      }),
    ])

    // Výpočet rastu (príklad)
    const lastMonth = new Date()
    lastMonth.setMonth(lastMonth.getMonth() - 1)
    const usersLastMonth = await prisma.user.count({
      where: {
        createdAt: { lt: lastMonth },
      },
    })
    const growth = usersLastMonth > 0
      ? Math.round(((totalUsers - usersLastMonth) / usersLastMonth) * 100)
      : 0

    return NextResponse.json({
      totalUsers,
      totalRevenue: totalRevenue._sum.amount || 0,
      activeProjects,
      completedProjects,
      growth,
    })
  } catch (error) {
    console.error('Admin stats error:', error)
    return NextResponse.json(
      { error: 'Chyba pri načítaní štatistík' },
      { status: 500 }
    )
  }
}

