import { SEOMetadata } from '@/types';
import { injectXMPIntoWebP } from './webpMetadata';

export interface ConversionInfo {
  originalFormat: string;
  finalFormat: string;
  originalSize: number;
  finalSize: number;
  reduction: number;
}

export const getImageFormat = (dataUrl: string): string => {
  const match = dataUrl.match(/^data:image\/([^;]+);/);
  return match ? match[1].toUpperCase() : 'UNKNOWN';
};

export const getImageSize = (dataUrl: string): number => {
  const base64 = dataUrl.split(',')[1];
  return Math.round((base64.length * 3) / 4);
};

export const generateSeoFilename = (metadata: SEOMetadata): string => {
  const title = metadata.title || 'image';
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  return `${slug}.webp`;
};

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const convertToWebP = async (
  imageDataUrl: string,
  metadata: SEOMetadata,
  quality: number = 85
): Promise<{ dataUrl: string; info: ConversionInfo }> => {
  const originalFormat = getImageFormat(imageDataUrl);
  const originalSize = getImageSize(imageDataUrl);

  const img = await loadImage(imageDataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  ctx.drawImage(img, 0, 0);

  let webpDataUrl = canvas.toDataURL('image/webp', quality / 100);

  // Inject XMP metadata into the WebP RIFF container.
  // We pass canvas.width / canvas.height so the injector never needs to parse
  // the VP8 bitstream – avoids the VP8 dimension off-by-one bug entirely.
  webpDataUrl = injectXMPIntoWebP(webpDataUrl, metadata, canvas.width, canvas.height);

  const finalSize = getImageSize(webpDataUrl);
  const reduction = Math.round(((originalSize - finalSize) / originalSize) * 100);

  const info: ConversionInfo = {
    originalFormat,
    finalFormat: 'WEBP',
    originalSize,
    finalSize,
    reduction: Math.max(0, reduction),
  };

  return { dataUrl: webpDataUrl, info };
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const isJpegFormat = (dataUrl: string): boolean => {
  return dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg');
};

export const convertToJpeg = async (dataUrl: string): Promise<string> => {
  if (isJpegFormat(dataUrl)) {
    return dataUrl;
  }

  const img = await loadImage(dataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  return canvas.toDataURL('image/jpeg', 0.92);
};
