'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { FileUpload } from '@/components/upload/FileUpload'
import { Button } from '@/components/ui/button'
import { Languages, Play, Download, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

const SUPPORTED_LANGUAGES = [
  { code: 'sk', name: 'Slovenčina' },
  { code: 'en', name: 'Angličtina' },
  { code: 'de', name: 'Nemčina' },
  { code: 'es', name: 'Španielčina' },
  { code: 'fr', name: 'Francúzština' },
  { code: 'it', name: 'Taliančina' },
  { code: 'pl', name: 'Polština' },
  { code: 'cs', name: 'Čeština' },
]

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [selectedFile, setSelectedFile] = useState<File | string | null>(null)
  const [fileType, setFileType] = useState<'file' | 'url' | null>(null)
  const [inputLanguage, setInputLanguage] = useState('auto')
  const [outputLanguage, setOutputLanguage] = useState('sk')
  const [useVoiceClone, setUseVoiceClone] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [projectId, setProjectId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  if (status === 'loading') {
    return <div className="container mx-auto px-4 py-8">Načítavanie...</div>
  }

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  const handleFileSelect = (file: File | string, type: 'file' | 'url') => {
    setSelectedFile(file)
    setFileType(type)
  }

  const handleStartProcessing = async () => {
    if (!selectedFile) {
      setError('Prosím, vyberte súbor alebo vložte link')
      return
    }

    setIsProcessing(true)
    setError(null)
    setSuccess(null)

    try {
      const formData = new FormData()
      if (fileType === 'file' && selectedFile instanceof File) {
        formData.append('file', selectedFile)
        formData.append('inputType', selectedFile.type.startsWith('audio/') ? 'AUDIO' : 'VIDEO')
      } else {
        // Normalizovať URL - odstrániť nesprávne zakódované znaky
        let cleanUrl = (selectedFile as string).trim()
        // Opraviť backslashes na forward slashes
        cleanUrl = cleanUrl.replace(/\\/g, '/')
        // Dekódovať URL ak je zakódovaná
        try {
          cleanUrl = decodeURIComponent(cleanUrl)
        } catch (e) {
          // Ak dekódovanie zlyhá, použiť pôvodnú URL
          console.warn('Could not decode URL:', e)
        }
        formData.append('url', cleanUrl)
        formData.append('inputType', 'PODCAST_LINK')
      }
      formData.append('inputLanguage', inputLanguage)
      formData.append('outputLanguage', outputLanguage)
      formData.append('useVoiceClone', useVoiceClone.toString())

      const response = await fetch('/api/projects/create', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Chyba pri vytváraní projektu')
      }

      const data = await response.json()
      setProjectId(data.projectId)
      setSuccess('Projekt bol úspešne vytvorený! Spracovanie prebieha...')
      
      // Invalidovať cache projektov, aby sa zobrazil nový projekt
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      
      // Presmerovať na stránku projektov po 1 sekunde
      setTimeout(() => {
        router.push('/projects')
      }, 1000)
    } catch (error) {
      console.error('Error:', error)
      setError(error instanceof Error ? error.message : 'Chyba pri spracovaní. Skúste to znova.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/projects">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Moje projekty
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          </div>
          <div className="flex gap-4 items-center">
            <span className="text-sm text-gray-600">{session?.user?.email}</span>
            <Button variant="outline" size="sm">Nastavenia</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold mb-8 text-gray-900">Nový projekt</h2>

          {/* File Upload */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h3 className="text-xl font-semibold mb-4 text-gray-900">1. Nahrajte súbor alebo vložte link</h3>
            <FileUpload onFileSelect={handleFileSelect} />
          </div>

          {/* Language Selection */}
          {selectedFile && (
            <>
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h3 className="text-xl font-semibold mb-4">2. Vyberte jazyky</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">
                      Vstupný jazyk
                    </label>
                    <select
                      value={inputLanguage}
                      onChange={(e) => setInputLanguage(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-gray-900 bg-white"
                    >
                      <option value="auto">Automatická detekcia</option>
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Výstupný jazyk
                    </label>
                    <select
                      value={outputLanguage}
                      onChange={(e) => setOutputLanguage(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-gray-900 bg-white"
                    >
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Voice Options */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h3 className="text-xl font-semibold mb-4">3. Nastavenia hlasu</h3>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useVoiceClone}
                    onChange={(e) => setUseVoiceClone(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span>Použiť klonovaný hlas (PREMIUM)</span>
                </label>
                <p className="text-sm text-gray-500 mt-2">
                  Klonovaný hlas vytvorí identický hlas pôvodného speakera v preloženom jazyku
                </p>
              </div>

              {/* Start Processing */}
              <div className="flex justify-end">
                <Button
                  onClick={handleStartProcessing}
                  disabled={isProcessing}
                  size="lg"
                  className="px-8"
                >
                  {isProcessing ? 'Spracovávanie...' : 'Začať preklad'}
                </Button>
              </div>
            </>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-6">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-6">
              <p className="text-green-800">{success}</p>
            </div>
          )}

          {/* Processing Status */}
          {projectId && (
            <div className="bg-white rounded-lg shadow p-6 mt-6">
              <h3 className="text-xl font-semibold mb-4">Stav spracovania</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                  <span>Spracovanie prebieha...</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-primary-600 h-2 rounded-full" style={{ width: '45%' }}></div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Presmerovávanie na stránku projektov...
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

