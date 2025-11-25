import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Check } from 'lucide-react'

const PLANS = [
  {
    name: 'BASIC',
    price: 19,
    period: 'mesiac',
    credits: 100,
    extraPrice: 0.18,
    features: [
      'Syntetický hlas',
      '100 minút mesačne',
      'Extra minúty: 0,18 €/min',
      'Podpora emailom',
      'Základné formáty',
    ],
    popular: false,
  },
  {
    name: 'PREMIUM',
    price: 49,
    period: 'mesiac',
    credits: 300,
    extraPrice: 0.14,
    features: [
      'Klonovaný hlas',
      'Dabing videí',
      '300 minút mesačne',
      'Extra minúty: 0,14 €/min',
      'Prioritná podpora',
      'Všetky formáty',
      'Lipsync (čoskoro)',
    ],
    popular: true,
  },
  {
    name: 'PRO',
    price: 99,
    period: 'mesiac',
    credits: 800,
    extraPrice: 0.10,
    features: [
      'Hromadné spracovanie',
      'API prístup',
      '800 minút mesačne',
      'Extra minúty: 0,10 €/min',
      'Dedikovaná podpora',
      'White-label riešenie',
      'Custom integrácie',
    ],
    popular: false,
  },
]

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold">
            Podcast Translator
          </Link>
          <nav className="flex gap-4">
            <Link href="/login" className="text-sm hover:underline">Prihlásiť sa</Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-4">Cenové balíčky</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Vyberte si balíček, ktorý najlepšie vyhovuje vašim potrebám
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`bg-white rounded-lg shadow-lg p-8 ${
                plan.popular
                  ? 'border-2 border-primary-500 transform scale-105'
                  : 'border'
              }`}
            >
              {plan.popular && (
                <div className="bg-primary-500 text-white text-sm font-semibold px-3 py-1 rounded-full inline-block mb-4">
                  Najobľúbenejšie
                </div>
              )}

              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="mb-6">
                <span className="text-4xl font-bold">{plan.price} €</span>
                <span className="text-gray-600">/{plan.period}</span>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <Check className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className="w-full"
                variant={plan.popular ? 'default' : 'outline'}
                size="lg"
              >
                Začať teraz
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-20 text-center">
          <h2 className="text-3xl font-bold mb-4">Potrebujete viac?</h2>
          <p className="text-gray-600 mb-6">
            Pre veľké organizácie a špeciálne požiadavky ponúkame individuálne riešenia
          </p>
          <Button size="lg" variant="outline">
            Kontaktovať pre ENTERPRISE
          </Button>
        </div>
      </main>
    </div>
  )
}

