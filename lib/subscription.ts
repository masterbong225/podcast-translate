import { SubscriptionTier } from '@prisma/client'

export interface SubscriptionPlan {
  tier: SubscriptionTier
  name: string
  price: number
  credits: number // minúty mesačne
  extraMinutePrice: number
  features: string[]
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionTier, SubscriptionPlan> = {
  FREE: {
    tier: 'FREE',
    name: 'Free',
    price: 0,
    credits: 0,
    extraMinutePrice: 0.20,
    features: [
      'Obmedzené funkcie',
      'Syntetický hlas',
      'Základné formáty',
    ],
  },
  BASIC: {
    tier: 'BASIC',
    name: 'Basic',
    price: 19,
    credits: 100,
    extraMinutePrice: 0.18,
    features: [
      'Syntetický hlas',
      '100 minút mesačne',
      'Extra minúty: 0,18 €/min',
      'Podpora emailom',
    ],
  },
  PREMIUM: {
    tier: 'PREMIUM',
    name: 'Premium',
    price: 49,
    credits: 300,
    extraMinutePrice: 0.14,
    features: [
      'Klonovaný hlas',
      'Dabing videí',
      '300 minút mesačne',
      'Extra minúty: 0,14 €/min',
      'Prioritná podpora',
    ],
  },
  PRO: {
    tier: 'PRO',
    name: 'Pro',
    price: 99,
    credits: 800,
    extraMinutePrice: 0.10,
    features: [
      'Hromadné spracovanie',
      'API prístup',
      '800 minút mesačne',
      'Extra minúty: 0,10 €/min',
      'Dedikovaná podpora',
    ],
  },
  ENTERPRISE: {
    tier: 'ENTERPRISE',
    name: 'Enterprise',
    price: 0, // individuálna cena
    credits: Infinity,
    extraMinutePrice: 0.08,
    features: [
      'Neobmedzené funkcie',
      'Neobmedzené minúty',
      'White-label riešenie',
      'Dedikovaná podpora',
      'Custom integrácie',
    ],
  },
}

export function calculateCost(
  duration: number, // v sekundách
  tier: SubscriptionTier,
  availableCredits: number
): { creditsUsed: number; extraCost: number } {
  const plan = SUBSCRIPTION_PLANS[tier]
  const minutes = duration / 60

  if (minutes <= availableCredits) {
    return {
      creditsUsed: minutes,
      extraCost: 0,
    }
  }

  const extraMinutes = minutes - availableCredits
  const extraCost = extraMinutes * plan.extraMinutePrice

  return {
    creditsUsed: minutes,
    extraCost,
  }
}

export function canUseFeature(
  feature: 'voiceClone' | 'videoDubbing' | 'batchProcessing' | 'api',
  tier: SubscriptionTier
): boolean {
  switch (feature) {
    case 'voiceClone':
      return tier === 'PREMIUM' || tier === 'PRO' || tier === 'ENTERPRISE'
    case 'videoDubbing':
      return tier === 'PREMIUM' || tier === 'PRO' || tier === 'ENTERPRISE'
    case 'batchProcessing':
      return tier === 'PRO' || tier === 'ENTERPRISE'
    case 'api':
      return tier === 'PRO' || tier === 'ENTERPRISE'
    default:
      return false
  }
}

