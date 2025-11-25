'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Music, Plus, X } from 'lucide-react'

interface PlaylistSelectorProps {
  projectId: string
  onAdded?: () => void
}

export default function PlaylistSelector({ projectId, onAdded }: PlaylistSelectorProps) {
  const [showModal, setShowModal] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newPlaylistName, setNewPlaylistName] = useState('')
  const [newPlaylistCategory, setNewPlaylistCategory] = useState('')
  const queryClient = useQueryClient()

  const { data: playlists, isLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: async () => {
      const res = await fetch('/api/playlists')
      if (!res.ok) throw new Error('Failed to fetch playlists')
      return res.json()
    },
  })

  const handleAddToPlaylist = async (playlistId: string) => {
    try {
      const res = await fetch(`/api/playlists/${playlistId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Chyba pri pridávaní do playlistu')
      }

      queryClient.invalidateQueries({ queryKey: ['playlists'] })
      setShowModal(false)
      onAdded?.()
      alert('Projekt bol pridaný do playlistu')
    } catch (error) {
      console.error('Error adding to playlist:', error)
      alert(error instanceof Error ? error.message : 'Chyba pri pridávaní do playlistu')
    }
  }

  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) {
      alert('Názov playlistu je povinný')
      return
    }

    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPlaylistName.trim(),
          category: newPlaylistCategory.trim() || null,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Chyba pri vytváraní playlistu')
      }

      const newPlaylist = await res.json()
      queryClient.invalidateQueries({ queryKey: ['playlists'] })
      setNewPlaylistName('')
      setNewPlaylistCategory('')
      setShowCreateForm(false)
      
      // Automaticky pridať projekt do nového playlistu
      await handleAddToPlaylist(newPlaylist.id)
    } catch (error) {
      console.error('Error creating playlist:', error)
      alert(error instanceof Error ? error.message : 'Chyba pri vytváraní playlistu')
    }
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
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowModal(true)}
      >
        <Music className="w-4 h-4 mr-2" />
        Pridať do playlistu
      </Button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Vybrať playlist</h2>
              <button
                onClick={() => {
                  setShowModal(false)
                  setShowCreateForm(false)
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {showCreateForm ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Názov playlistu *
                  </label>
                  <input
                    type="text"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                    placeholder="Napríklad: Skydive Radio"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kategória (voliteľné)
                  </label>
                  <input
                    type="text"
                    value={newPlaylistCategory}
                    onChange={(e) => setNewPlaylistCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                    placeholder="Napríklad: Podcasty"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleCreatePlaylist}
                    className="flex-1"
                  >
                    Vytvoriť a pridať
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCreateForm(false)
                      setNewPlaylistName('')
                      setNewPlaylistCategory('')
                    }}
                  >
                    Zrušiť
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {isLoading ? (
                  <div className="text-center py-4 text-gray-600">Načítavanie...</div>
                ) : playlists && playlists.length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(playlistsByCategory).map(([category, categoryPlaylists]) => (
                      <div key={category}>
                        <h3 className="text-sm font-semibold text-gray-700 mb-2">
                          {category}
                        </h3>
                        <div className="space-y-2">
                          {categoryPlaylists.map((playlist: any) => (
                            <button
                              key={playlist.id}
                              onClick={() => handleAddToPlaylist(playlist.id)}
                              className="w-full text-left px-4 py-2 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
                            >
                              <div className="font-medium text-gray-900">{playlist.name}</div>
                              {playlist.description && (
                                <div className="text-sm text-gray-500">{playlist.description}</div>
                              )}
                              <div className="text-xs text-gray-400 mt-1">
                                {playlist.items?.length || 0} položiek
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-600">
                    Zatiaľ nemáte žiadne playlisty
                  </div>
                )}

                <div className="mt-4 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => setShowCreateForm(true)}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Vytvoriť nový playlist
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

