import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Upload, Languages, Mic, Video } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Podcast Translator</h1>
          <nav className="flex gap-4">
            <Link href="/login" className="text-sm hover:underline text-gray-700">Prihlásiť sa</Link>
            <Link href="/register" className="text-sm hover:underline text-gray-700">Registrovať sa</Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-5xl font-bold mb-6 text-gray-900">
          Preložte svoje podcasty a videá<br />
          do akéhokoľvek jazyka
        </h2>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Profesionálny preklad podcastov a dabing videí s podporou STT, prekladu a TTS.
          Klonovanie hlasu pre prémiových používateľov.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/dashboard">
            <Button size="lg" className="text-lg px-8">
              Začať teraz
            </Button>
          </Link>
          <Link href="/pricing">
            <Button size="lg" variant="outline" className="text-lg px-8">
              Cenové balíčky
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-20">
        <h3 className="text-3xl font-bold text-center mb-12 text-gray-900">Ako to funguje</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="text-center p-6 border rounded-lg">
            <Upload className="w-12 h-12 mx-auto mb-4 text-primary-600" />
            <h4 className="text-xl font-semibold mb-2 text-gray-900">Nahrajte súbor</h4>
            <p className="text-gray-600">
              Nahrajte audio/video súbor alebo vložte link na podcast/YouTube
            </p>
          </div>
          <div className="text-center p-6 border rounded-lg">
            <Mic className="w-12 h-12 mx-auto mb-4 text-primary-600" />
            <h4 className="text-xl font-semibold mb-2">Speech-to-Text</h4>
            <p className="text-gray-600">
              Automatický prepis audia pomocou OpenAI Whisper
            </p>
          </div>
          <div className="text-center p-6 border rounded-lg">
            <Languages className="w-12 h-12 mx-auto mb-4 text-primary-600" />
            <h4 className="text-xl font-semibold mb-2">Preklad</h4>
            <p className="text-gray-600">
              Preklad do viacerých jazykov pomocou OpenAI/DeepL
            </p>
          </div>
          <div className="text-center p-6 border rounded-lg">
            <Video className="w-12 h-12 mx-auto mb-4 text-primary-600" />
            <h4 className="text-xl font-semibold mb-2">Text-to-Speech</h4>
            <p className="text-gray-600">
              Syntetický alebo klonovaný hlas v preloženom jazyku
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="bg-gray-50 py-20">
        <div className="container mx-auto px-4">
          <h3 className="text-3xl font-bold text-center mb-12 text-gray-900">Cenové balíčky</h3>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="bg-white p-8 rounded-lg border">
              <h4 className="text-2xl font-bold mb-2 text-gray-900">BASIC</h4>
              <p className="text-4xl font-bold mb-4 text-gray-900">19 €<span className="text-lg font-normal text-gray-600">/mesiac</span></p>
              <ul className="space-y-2 mb-6">
                <li className="text-gray-700">✓ Syntetický hlas</li>
                <li>✓ 100 minút mesačne</li>
                <li>✓ Extra minúty: 0,18 €/min</li>
              </ul>
            </div>
            <div className="bg-white p-8 rounded-lg border-2 border-primary-500">
              <h4 className="text-2xl font-bold mb-2">PREMIUM</h4>
              <p className="text-4xl font-bold mb-4">49 €<span className="text-lg font-normal">/mesiac</span></p>
              <ul className="space-y-2 mb-6">
                <li>✓ Klonovaný hlas</li>
                <li>✓ Dabing videí</li>
                <li>✓ 300 minút mesačne</li>
                <li>✓ Extra minúty: 0,14 €/min</li>
              </ul>
            </div>
            <div className="bg-white p-8 rounded-lg border">
              <h4 className="text-2xl font-bold mb-2">PRO</h4>
              <p className="text-4xl font-bold mb-4">99 €<span className="text-lg font-normal">/mesiac</span></p>
              <ul className="space-y-2 mb-6">
                <li>✓ Hromadné spracovanie</li>
                <li>✓ API prístup</li>
                <li>✓ 800 minút mesačne</li>
                <li>✓ Extra minúty: 0,10 €/min</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>&copy; 2025 Podcast Translator. Všetky práva vyhradené.</p>
        </div>
      </footer>
    </div>
  )
}

