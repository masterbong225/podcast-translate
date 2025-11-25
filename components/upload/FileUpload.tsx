'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileAudio, FileVideo, Link as LinkIcon, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface FileUploadProps {
  onFileSelect: (file: File | string, type: 'file' | 'url') => void
  acceptedTypes?: string[]
  maxSize?: number
}

export function FileUpload({ onFileSelect, acceptedTypes, maxSize = 100 * 1024 * 1024 }: FileUploadProps) {
  const [uploadType, setUploadType] = useState<'file' | 'url'>('file')
  const [url, setUrl] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      setSelectedFile(file)
      onFileSelect(file, 'file')
    }
  }, [onFileSelect])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedTypes ? {
      'audio/*': ['.mp3', '.wav', '.m4a'],
      'video/*': ['.mp4', '.mov', '.avi'],
    } : undefined,
    maxSize,
    multiple: false,
  })

  const handleUrlSubmit = () => {
    if (url.trim()) {
      onFileSelect(url.trim(), 'url')
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
  }

  return (
    <div className="space-y-4">
      {/* Upload Type Selector */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setUploadType('file')}
              className={`px-4 py-2 font-medium ${
            uploadType === 'file'
              ? 'border-b-2 border-primary-600 text-primary-600'
              : 'text-gray-700'
          }`}
        >
          <Upload className="w-4 h-4 inline mr-2" />
          Nahrať súbor
        </button>
        <button
          onClick={() => setUploadType('url')}
          className={`px-4 py-2 font-medium ${
            uploadType === 'url'
              ? 'border-b-2 border-primary-600 text-primary-600'
              : 'text-gray-600'
          }`}
        >
          <LinkIcon className="w-4 h-4 inline mr-2" />
          Vložiť link
        </button>
      </div>

      {/* File Upload */}
      {uploadType === 'file' && (
        <div>
          {selectedFile ? (
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {selectedFile.type.startsWith('audio/') ? (
                    <FileAudio className="w-8 h-8 text-primary-600" />
                  ) : (
                    <FileVideo className="w-8 h-8 text-primary-600" />
                  )}
                  <div>
                  <p className="font-medium text-gray-900">{selectedFile.name}</p>
                  <p className="text-sm text-gray-600">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                  </div>
                </div>
                <button
                  onClick={removeFile}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-300 hover:border-primary-400'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              {isDragActive ? (
                <p className="text-primary-600">Pustite súbor tu...</p>
              ) : (
                <>
                  <p className="text-lg font-medium mb-2 text-gray-900">
                    Presuňte súbor sem alebo kliknite na výber
                  </p>
                  <p className="text-sm text-gray-600">
                    Podporované formáty: MP3, WAV, M4A, MP4
                  </p>
                  <p className="text-sm text-gray-600">
                    Maximálna veľkosť: 100 MB
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* URL Input */}
      {uploadType === 'url' && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Vložte link na YouTube, Spotify, Apple Podcasts alebo RSS feed"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-gray-900 bg-white"
              onKeyPress={(e) => e.key === 'Enter' && handleUrlSubmit()}
            />
            <Button onClick={handleUrlSubmit}>Pridať</Button>
          </div>
          <p className="text-sm text-gray-600">
            Podporované: YouTube, Spotify, Apple Podcasts, RSS feedy
          </p>
        </div>
      )}
    </div>
  )
}

