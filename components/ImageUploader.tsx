'use client';

import { useState, useCallback } from 'react';
import { ImageInfo } from '@/types';

interface ImageUploaderProps {
  onImageSelect: (image: ImageInfo) => void;
}

export default function ImageUploader({ onImageSelect }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndProcessFile = useCallback((file: File) => {
    setError(null);
    
    const fileType = file.type || '';
    const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
    
    if (!supportedTypes.includes(fileType)) {
      setError('Unsupported format. Please upload JPG, PNG, WEBP, or AVIF.');
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setError('Image must be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const format = fileType.replace('image/', '').toUpperCase();
      onImageSelect({
        name: file.name,
        size: file.size,
        dataUrl,
        originalFormat: format,
      });
    };
    reader.readAsDataURL(file);
  }, [onImageSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      validateAndProcessFile(file);
    }
  }, [validateAndProcessFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndProcessFile(file);
    }
  }, [validateAndProcessFile]);

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <h2 className="text-lg font-semibold mb-4 text-white">Step 3: Upload Image</h2>
      
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? 'border-accent bg-accent/10'
            : 'border-gray-700 hover:border-gray-600'
        }`}
      >
        <input
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,image/avif"
          onChange={handleFileInput}
          className="hidden"
          id="image-upload"
        />
        <label htmlFor="image-upload" className="cursor-pointer">
          <div className="space-y-3">
            <div className="text-4xl">📁</div>
            <p className="text-gray-300">
              Drag & drop your image here
            </p>
            <p className="text-gray-500 text-sm">
              or click to browse
            </p>
            <p className="text-gray-600 text-xs mt-2">
              Accepts: JPG, PNG, WEBP, AVIF
            </p>
          </div>
        </label>
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-900/30 border border-red-800 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}
