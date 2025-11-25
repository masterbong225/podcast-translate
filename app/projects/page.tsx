'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Play, Download, Clock, CheckCircle, XCircle, FileText, Music, RefreshCw, Trash2 } from 'lucide-react'
import { AudioPlayer } from '@/components/audio/AudioPlayer'
import { Playlist } from '@/components/playlist/Playlist'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import PlaylistSelector from '@/components/playlist/PlaylistSelector'

export default function ProjectsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [playlist, setPlaylist] = useState<Array<{ id: string; title: string; audioUrl: string; projectId?: string }>>([])
  const [deletingProjects, setDeletingProjects] = useState<Set<string>>(new Set())
  
  // Obnoviť projekty pri načítaní stránky (napr. po vytvorení nového projektu)
  useEffect(() => {
    // Invalidovať cache a obnoviť data pri načítaní stránky
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    
    // Obnoviť aj pri focus na okno (keď sa používateľ vráti na stránku)
    const handleFocus = () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
    }
    window.addEventListener('focus', handleFocus)
    
    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [queryClient])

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
      // Aj keď nie sú projekty v spracovaní, obnoviť každých 10 sekúnd (pre nové projekty)
      return 10000
    },
    refetchOnWindowFocus: true, // Obnoviť pri návrate na stránku
    refetchOnMount: true, // Obnoviť pri načítaní komponentu
    staleTime: 0, // Data je okamžite zastaralá, aby sa vždy načítali najnovšie
    cacheTime: 0, // Neukladať do cache, vždy načítať fresh data
  })

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('Naozaj chcete vymazať tento projekt? Táto akcia je nezvratná.')) {
      return
    }

    setDeletingProjects(prev => new Set(prev).add(projectId))

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Chyba pri mazaní projektu')
      }

      // Obnoviť zoznam projektov
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      
      // Odstrániť z playlistu, ak tam je
      setPlaylist(prev => prev.filter(item => item.id !== projectId))
    } catch (error) {
      console.error('Error deleting project:', error)
      alert(error instanceof Error ? error.message : 'Chyba pri mazaní projektu')
    } finally {
      setDeletingProjects(prev => {
        const newSet = new Set(prev)
        newSet.delete(projectId)
        return newSet
      })
    }
  }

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
          <div className="flex gap-4 items-center">
            <NotificationBell />
            <Link href="/playlists">
              <Button variant="outline" size="sm">
                <Music className="w-4 h-4 mr-2" />
                Playlisty
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Obnovovanie...' : 'Obnoviť'}
            </Button>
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
                  <div className="flex gap-2 ml-4 flex-wrap">
                    {project.status === 'COMPLETED' && (
                      <>
                        {/* Pridať do playlistu */}
                        {project.outputFile && (
                          <PlaylistSelector projectId={project.id} />
                        )}
                        
                        {/* Stiahnuť audio */}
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
                        
                        {/* Titulky */}
                        {(project.transcript || project.translatedText) && (
                          <>
                            {project.transcript && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  window.location.href = `/api/projects/${project.id}/subtitles?lang=original&format=text`
                                }}
                              >
                                <FileText className="w-4 h-4 mr-2" />
                                Titulky (originál)
                              </Button>
                            )}
                            {project.translatedText && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  window.location.href = `/api/projects/${project.id}/subtitles?lang=translated&format=text`
                                }}
                              >
                                <FileText className="w-4 h-4 mr-2" />
                                Titulky (preklad)
                              </Button>
                            )}
                          </>
                        )}
                      </>
                    )}
                    
                    {/* Tlačidlo na zmazanie - pre všetky projekty */}
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleDeleteProject(project.id)}
                      disabled={deletingProjects.has(project.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      {deletingProjects.has(project.id) ? 'Maže sa...' : 'Zmazať'}
                    </Button>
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

      {/* Playlist */}
      {playlist.length > 0 && (
        <Playlist
          items={playlist}
          onRemove={(id) => {
            setPlaylist(prev => prev.filter(item => item.id !== id))
          }}
        />
      )}
    </div>
  )
}

