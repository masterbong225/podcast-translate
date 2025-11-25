import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import Stripe from 'stripe'
import { prisma } from '@/lib/prisma'
import { SUBSCRIPTION_PLANS } from '@/lib/subscription'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const { tier, paymentMethod } = await request.json()

    if (!tier || !['BASIC', 'PREMIUM', 'PRO'].includes(tier)) {
      return NextResponse.json(
        { error: 'Neplatný balíček' },
        { status: 400 }
      )
    }

    const plan = SUBSCRIPTION_PLANS[tier as keyof typeof SUBSCRIPTION_PLANS]
    const amount = Math.round(plan.price * 100) // Stripe používa centy

    // Vytvorenie PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'eur',
      payment_method: paymentMethod,
      customer: await getOrCreateCustomer(session.user.id, session.user.email!),
      metadata: {
        userId: session.user.id,
        tier,
      },
    })

    // Vytvorenie záznamu o platbe
    await prisma.payment.create({
      data: {
        userId: session.user.id,
        amount: plan.price,
        status: 'pending',
        paymentMethod: 'stripe',
        paymentIntentId: paymentIntent.id,
        subscriptionTier: tier as any,
      },
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    })
  } catch (error) {
    console.error('Stripe error:', error)
    return NextResponse.json(
      { error: 'Chyba pri spracovaní platby' },
      { status: 500 }
    )
  }
}

async function getOrCreateCustomer(userId: string, email: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  })

  // V produkcii by ste mali uložiť Stripe customer ID do databázy
  // Zatiaľ vytvoríme nového zákazníka
  const customer = await stripe.customers.create({
    email,
    metadata: {
      userId,
    },
  })

  return customer.id
}

// Webhook pre Stripe
export async function PUT(request: NextRequest) {
  const sig = request.headers.get('stripe-signature')!
  const body = await request.text()

  try {
    const event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent
      const userId = paymentIntent.metadata.userId
      const tier = paymentIntent.metadata.tier

      // Aktualizovať predplatné používateľa
      const plan = SUBSCRIPTION_PLANS[tier as keyof typeof SUBSCRIPTION_PLANS]
      const endDate = new Date()
      endDate.setMonth(endDate.getMonth() + 1)

      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionTier: tier as any,
          subscriptionStartDate: new Date(),
          subscriptionEndDate: endDate,
          credits: plan.credits,
        },
      })

      // Aktualizovať stav platby
      await prisma.payment.updateMany({
        where: { paymentIntentId: paymentIntent.id },
        data: { status: 'completed' },
      })
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook error' },
      { status: 400 }
    )
  }
}

