'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Music, Play, Folder } from 'lucide-react'

export default function PlaylistsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const queryClient = useQueryClient()

  const { data: playlists, isLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: async () => {
      const res = await fetch('/api/playlists')
      if (!res.ok) throw new Error('Failed to fetch playlists')
      return res.json()
    },
  })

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

  // Zoskupiť playlisty podľa kategórie
  const playlistsByCategory: Record<string, any[]> = {}
  if (playlists) {
    playlists.forEach((playlist: any) => {
      const category = playlist.category || 'Bez kategórie'
      if (!playlistsByCategory[category]) {
        playlistsByCategory[category] = []
      }
      playlistsByCategory[category].push(playlist)
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
      {/* Header */}
      <header className="bg-gray-900/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-6">
            <Link href="/projects">
              <Button variant="outline" size="sm" className="bg-transparent border-gray-700 text-white hover:bg-gray-800">
                Moje projekty
              </Button>
            </Link>
            <h1 className="text-2xl font-bold">Playlisty</h1>
          </div>
          <div className="flex gap-4 items-center">
            <span className="text-sm text-gray-400">{session?.user?.email}</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Kategórie a playlisty */}
        {playlists && playlists.length > 0 ? (
          <div className="space-y-8">
            {Object.entries(playlistsByCategory).map(([category, categoryPlaylists]) => (
              <div key={category}>
                <div className="flex items-center gap-2 mb-4">
                  <Folder className="w-5 h-5 text-gray-400" />
                  <h2 className="text-xl font-bold">{category}</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {categoryPlaylists.map((playlist: any) => (
                    <Link
                      key={playlist.id}
                      href={`/playlists/${playlist.id}`}
                      className="group bg-gray-800/50 hover:bg-gray-800 rounded-lg p-4 transition-all cursor-pointer"
                    >
                      <div className="relative mb-4">
                        <div className="aspect-square bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                          <Music className="w-16 h-16 text-white opacity-80" />
                        </div>
                        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="bg-green-500 rounded-full p-3 shadow-lg hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 text-black fill-black" />
                          </div>
                        </div>
                      </div>
                      <h3 className="font-semibold text-white mb-1 truncate">{playlist.name}</h3>
                      <p className="text-sm text-gray-400">
                        {playlist.items?.length || 0} {playlist.items?.length === 1 ? 'skladba' : 'skladieb'}
                      </p>
                      {playlist.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{playlist.description}</p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <Music className="w-24 h-24 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Zatiaľ nemáte žiadne playlisty</h2>
            <p className="text-gray-400 mb-6">Vytvorte si prvý playlist a začnite organizovať svoje preklady</p>
            <Link href="/projects">
              <Button className="bg-green-500 hover:bg-green-600 text-white">
                Prejsť na projekty
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}

