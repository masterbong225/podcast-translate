'use client'

import { useState } from 'react'
import { AudioPlayer } from '@/components/audio/AudioPlayer'
import { Music, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface PlaylistItem {
  id: string
  title: string
  audioUrl: string
  projectId?: string
}

interface PlaylistProps {
  items: PlaylistItem[]
  onRemove?: (id: string) => void
}

export function Playlist({ items, onRemove }: PlaylistProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isExpanded, setIsExpanded] = useState(false)

  if (items.length === 0) {
    return null
  }

  const currentItem = items[currentIndex]
  const nextItem = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex(currentIndex + 1)
    }
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <div className="container mx-auto px-4 py-3">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Music className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">
              Playlist ({items.length})
            </h3>
            {items.length > 1 && (
              <span className="text-sm text-gray-500">
                {currentIndex + 1} / {items.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {items.length > 1 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? 'Skryť' : 'Zobraziť'} playlist
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                items.forEach(item => onRemove?.(item.id))
              }}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Current player */}
        {currentItem && (
          <AudioPlayer
            src={currentItem.audioUrl}
            title={currentItem.title}
            onEnded={nextItem}
            autoPlay={currentIndex === 0}
          />
        )}

        {/* Playlist items */}
        {isExpanded && items.length > 1 && (
          <div className="mt-4 max-h-60 overflow-y-auto border-t border-gray-200 pt-3">
            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                    index === currentIndex
                      ? 'bg-blue-50 border border-blue-200'
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setCurrentIndex(index)}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-medium text-blue-700">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {item.title}
                      </p>
                    </div>
                  </div>
                  {onRemove && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        onRemove(item.id)
                        if (index < currentIndex) {
                          setCurrentIndex(currentIndex - 1)
                        } else if (index === currentIndex && index < items.length - 1) {
                          // Keep current index, next item will play
                        }
                      }}
                      className="flex-shrink-0 ml-2"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

