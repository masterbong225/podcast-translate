'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Play, Download, Clock, CheckCircle, XCircle, FileText } from 'lucide-react'

export default function ProjectsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const { data: projects, isLoading, refetch } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await fetch('/api/projects')
      if (!res.ok) throw new Error('Failed to fetch projects')
      return res.json()
    },
    refetchInterval: (query) => {
      // Auto-refresh každé 3 sekundy, ak sú nejaké projekty v spracovaní
      const data = query.state.data as any[]
      if (data?.some((p: any) => p.status === 'PROCESSING' || p.status === 'PENDING')) {
        return 3000
      }
      return false
    },
  })

  if (status === 'loading' || isLoading) {
    return <div className="container mx-auto px-4 py-8">Načítavanie...</div>
  }

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'FAILED':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'PROCESSING':
        return <Clock className="w-5 h-5 text-yellow-600 animate-spin" />
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Moje projekty</h1>
          <div className="flex gap-4">
            <Link href="/dashboard">
              <Button>Nový projekt</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {projects && projects.length > 0 ? (
          <div className="grid gap-4">
            {projects.map((project: any) => (
              <div
                key={project.id}
                className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {getStatusIcon(project.status)}
                      <h3 className="text-xl font-semibold text-gray-900">{project.name}</h3>
                    </div>
                    <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-600 mb-2">
                      <div>
                        <span className="font-medium text-gray-900">Vstupný jazyk:</span> <span className="text-gray-600">{project.inputLanguage}</span>
                      </div>
                      <div>
                        <span className="font-medium">Výstupný jazyk:</span> {project.outputLanguage}
                      </div>
                      {project.duration && (
                        <div>
                          <span className="font-medium">Dĺžka:</span> {Math.round(project.duration / 60)} min
                        </div>
                      )}
                    </div>
                    {project.createdAt && (
                      <div className="text-xs text-gray-500 mb-2">
                        <span className="font-medium">Vytvorené:</span>{' '}
                        {new Date(project.createdAt).toLocaleString('sk-SK', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    )}
                    {project.status === 'PROCESSING' && (
                      <div className="mt-4">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-primary-600 h-2 rounded-full transition-all"
                            style={{ width: `${project.progress}%` }}
                          ></div>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">Spracovanie: {project.progress}%</p>
                      </div>
                    )}
                    {project.status === 'FAILED' && project.errorMessage && (
                      <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-sm text-red-800">
                          <strong>Chyba:</strong> {project.errorMessage}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    {project.status === 'COMPLETED' && (
                      <>
                        {project.transcript && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              window.location.href = `/api/projects/${project.id}/subtitles?lang=original`
                            }}
                          >
                            <FileText className="w-4 h-4 mr-2" />
                            Titulky
                          </Button>
                        )}
                        {project.outputFile && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              window.location.href = `/api/projects/${project.id}/download?type=audio`
                            }}
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Stiahnuť audio
                          </Button>
                        )}
                        {project.outputVideo && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              window.location.href = `/api/projects/${project.id}/download?type=video`
                            }}
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Stiahnuť video
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">Zatiaľ nemáte žiadne projekty</p>
            <Link href="/dashboard">
              <Button>Vytvoriť prvý projekt</Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}

