import React, { useCallback, useState } from 'react'
import { Upload, FileText, X } from 'lucide-react'
import clsx from 'clsx'
import { formatFileSize } from '../../utils/format'

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void
  accept?: string
  multiple?: boolean
  isUploading?: boolean
  maxSizeMB?: number
}

export function FileUpload({
  onFilesSelected,
  accept = '.pdf,.png,.jpg,.jpeg,.webp',
  multiple = true,
  isUploading = false,
  maxSizeMB = 10,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return
      const arr = Array.from(files).filter(
        (f) => f.size <= maxSizeMB * 1024 * 1024,
      )
      setSelectedFiles(arr)
      onFilesSelected(arr)
    },
    [maxSizeMB, onFilesSelected],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      handleFiles(e.dataTransfer.files)
    },
    [handleFiles],
  )

  const removeFile = (idx: number) => {
    const updated = selectedFiles.filter((_, i) => i !== idx)
    setSelectedFiles(updated)
    onFilesSelected(updated)
  }

  return (
    <div className="space-y-3">
      <label
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={clsx(
          'flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-xl cursor-pointer transition-colors',
          isDragging
            ? 'border-indigo-500 bg-indigo-50'
            : 'border-gray-300 bg-gray-50 hover:bg-gray-100 hover:border-gray-400',
          isUploading && 'opacity-50 pointer-events-none',
        )}
      >
        <Upload className="w-8 h-8 text-gray-400 mb-2" />
        <p className="text-sm font-medium text-gray-600">
          Drop files here or <span className="text-indigo-600">browse</span>
        </p>
        <p className="text-xs text-gray-400 mt-1">
          PDF, PNG, JPG up to {maxSizeMB}MB
        </p>
        <input
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      {selectedFiles.length > 0 && (
        <ul className="space-y-2">
          {selectedFiles.map((file, idx) => (
            <li
              key={idx}
              className="flex items-center gap-3 px-3 py-2 bg-gray-50 rounded-lg border border-gray-100"
            >
              <FileText size={16} className="text-indigo-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 truncate">{file.name}</p>
                <p className="text-xs text-gray-400">{formatFileSize(file.size)}</p>
              </div>
              <button
                onClick={() => removeFile(idx)}
                className="p-1 hover:bg-gray-200 rounded transition-colors text-gray-400"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
