'use client'

import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Download, FileText } from 'lucide-react'
import { useState } from 'react'

export default function ProjectTextView() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string
  const [textLanguage, setTextLanguage] = useState<'original' | 'translated'>('translated')

  const { data, isLoading, error } = useQuery({
    queryKey: ['project-text', projectId, textLanguage],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/text?lang=${textLanguage}`)
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to fetch text')
      }
      return res.json()
    },
    enabled: !!projectId,
  })

  if (status === 'loading' || isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Načítavanie...</div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">
            {error instanceof Error ? error.message : 'Chyba pri načítaní textu'}
          </p>
        </div>
        <Button onClick={() => router.back()} className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Späť
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Späť
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">
              {data?.projectName || 'Text projektu'}
            </h1>
          </div>
          <div className="flex gap-2">
            <Button
              variant={textLanguage === 'translated' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTextLanguage('translated')}
            >
              Slovenský text
            </Button>
            <Button
              variant={textLanguage === 'original' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTextLanguage('original')}
            >
              Originálny text
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.location.href = `/api/projects/${projectId}/subtitles?lang=${textLanguage}`
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Stiahnuť titulky
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="mb-4 text-sm text-gray-600">
            <span className="font-medium">Jazyk:</span> {data?.language || textLanguage === 'translated' ? 'Slovenčina' : 'Originál'}
          </div>
          <div className="prose max-w-none">
            <div className="whitespace-pre-wrap text-gray-900 leading-relaxed">
              {data?.text || 'Text nie je dostupný'}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

