'use client'

import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Play, Pause, SkipBack, SkipForward, Music, Trash2 } from 'lucide-react'
import { AudioPlayer } from '@/components/audio/AudioPlayer'

export default function PlaylistDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const playlistId = params.id as string
  const queryClient = useQueryClient()
  
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const { data: playlist, isLoading } = useQuery({
    queryKey: ['playlist', playlistId],
    queryFn: async () => {
      const res = await fetch(`/api/playlists/${playlistId}`)
      if (!res.ok) throw new Error('Failed to fetch playlist')
      return res.json()
    },
  })

  const tracks = playlist?.items?.map((item: any) => ({
    id: item.project.id,
    name: item.project.name,
    src: `/api/projects/${item.project.id}/download?type=audio`,
    duration: item.project.duration,
  })) || []

  const handlePlay = () => {
    if (tracks.length > 0) {
      setIsPlaying(true)
    }
  }

  const handlePause = () => {
    setIsPlaying(false)
  }

  const handleNext = () => {
    if (currentTrackIndex < tracks.length - 1) {
      setCurrentTrackIndex(currentTrackIndex + 1)
    } else {
      setCurrentTrackIndex(0) // Loop
    }
  }

  const handlePrevious = () => {
    if (currentTrackIndex > 0) {
      setCurrentTrackIndex(currentTrackIndex - 1)
    } else {
      setCurrentTrackIndex(tracks.length - 1) // Loop
    }
  }

  const handleTrackEnd = () => {
    handleNext()
  }

  const handleRemoveFromPlaylist = async (projectId: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/items?projectId=${projectId}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Chyba pri odstraňovaní z playlistu')
      }

      queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] })
      queryClient.invalidateQueries({ queryKey: ['playlists'] })
    } catch (error) {
      console.error('Error removing from playlist:', error)
      alert(error instanceof Error ? error.message : 'Chyba pri odstraňovaní z playlistu')
    }
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
        <div className="container mx-auto px-4 py-8">Načítavanie...</div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    router.push('/login')
    return null
  }

  if (!playlist) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
        <div className="container mx-auto px-4 py-8">
          <p>Playlist nebol nájdený</p>
          <Link href="/playlists">
            <Button className="mt-4">Späť na playlisty</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white pb-32">
      {/* Header s gradientom */}
      <div className="bg-gradient-to-b from-purple-600 to-gray-900 pt-16 pb-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-4 mb-6">
            <Link href="/playlists">
              <Button variant="outline" size="sm" className="bg-transparent border-gray-300 text-white hover:bg-white/10">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Späť
              </Button>
            </Link>
          </div>
          
          <div className="flex items-end gap-6">
            <div className="w-48 h-48 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg shadow-2xl flex items-center justify-center flex-shrink-0">
              <Music className="w-24 h-24 text-white opacity-80" />
            </div>
            <div className="flex-1 pb-2">
              <p className="text-sm font-medium mb-2">PLAYLIST</p>
              <h1 className="text-5xl md:text-7xl font-bold mb-4">{playlist.name}</h1>
              {playlist.description && (
                <p className="text-gray-300 mb-2">{playlist.description}</p>
              )}
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <span className="font-semibold text-white">{session?.user?.name || session?.user?.email}</span>
                <span>•</span>
                <span>{tracks.length} {tracks.length === 1 ? 'skladba' : 'skladieb'}</span>
                {playlist.category && (
                  <>
                    <span>•</span>
                    <span>{playlist.category}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Playlist controls */}
      <div className="bg-gray-900/50 backdrop-blur-sm sticky top-0 z-40 border-b border-gray-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={isPlaying ? handlePause : handlePlay}
              className="bg-green-500 hover:bg-green-400 rounded-full p-4 shadow-lg hover:scale-105 transition-transform"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 text-black fill-black" />
              ) : (
                <Play className="w-6 h-6 text-black fill-black" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Track list */}
      <div className="container mx-auto px-4 py-4">
        {tracks.length > 0 ? (
          <div className="space-y-1">
            {tracks.map((track: any, index: number) => (
              <div
                key={track.id}
                onClick={() => {
                  setCurrentTrackIndex(index)
                  setIsPlaying(true)
                }}
                className={`flex items-center gap-4 p-3 rounded-lg hover:bg-gray-800/50 cursor-pointer transition-colors ${
                  currentTrackIndex === index ? 'bg-gray-800' : ''
                }`}
              >
                <div className="w-10 text-center text-gray-400">
                  {currentTrackIndex === index && isPlaying ? (
                    <div className="flex items-center justify-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    </div>
                  ) : (
                    index + 1
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`font-medium truncate ${currentTrackIndex === index ? 'text-green-400' : 'text-white'}`}>
                    {track.name}
                  </div>
                  {track.duration && (
                    <div className="text-sm text-gray-400">
                      {Math.floor(track.duration / 60)}:{String(Math.floor(track.duration % 60)).padStart(2, '0')}
                    </div>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveFromPlaylist(track.id)
                  }}
                  className="text-gray-400 hover:text-white p-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <Music className="w-24 h-24 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Playlist je prázdny</h2>
            <p className="text-gray-400 mb-6">Pridajte projekty do tohto playlistu</p>
            <Link href="/projects">
              <Button className="bg-green-500 hover:bg-green-600 text-white">
                Prejsť na projekty
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Fixed audio player na spodku */}
      {tracks.length > 0 && tracks[currentTrackIndex] && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 z-50">
          <AudioPlayer
            src={tracks[currentTrackIndex].src}
            onEnded={handleTrackEnd}
            title={tracks[currentTrackIndex].name}
            autoPlay={isPlaying}
          />
          <div className="container mx-auto px-4 py-2 flex items-center justify-center gap-4">
            <button
              onClick={handlePrevious}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <span className="text-sm text-gray-400">
              {currentTrackIndex + 1} / {tracks.length}
            </span>
            <button
              onClick={handleNext}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

