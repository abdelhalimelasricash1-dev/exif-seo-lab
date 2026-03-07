'use client';

import { useState } from 'react';
import { ConversionInfo } from '@/types';
import { formatFileSize } from '@/lib/imageConverter';
import { convertToWebP, generateSeoFilename } from '@/lib/imageConverter';
import { SEOMetadata } from '@/types';

interface DownloadButtonProps {
  imageDataUrl: string;   // always a JPEG data URL
  filename: string;       // final filename (e.g. new-york-skyline.jpg)
  conversionInfo?: ConversionInfo | null;
  webpFilename?: string;
  metadata?: SEOMetadata | null;
}

export default function DownloadButton({
  imageDataUrl,
  filename,
  conversionInfo,
  webpFilename,
  metadata,
}: DownloadButtonProps) {
  const [isDownloading, setIsDownloading]   = useState(false);
  const [isConverting,  setIsConverting]    = useState(false);
  const [showSuccess,   setShowSuccess]     = useState(false);
  const [webpDataUrl,   setWebpDataUrl]     = useState<string | null>(null);
  const [webpInfo,      setWebpInfo]        = useState<ConversionInfo | null>(null);

  // ── JPEG download (primary) ────────────────────────────────────────────────
  const handleDownloadJpeg = async () => {
    setIsDownloading(true);
    await new Promise((r) => setTimeout(r, 300));

    const link      = document.createElement('a');
    link.href       = imageDataUrl;
    link.download   = filename || 'seo-optimized.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setIsDownloading(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  // ── WebP conversion + download (optional) ─────────────────────────────────
  const handleDownloadWebP = async () => {
    if (!metadata) return;
    setIsConverting(true);

    try {
      const { dataUrl, info } = await convertToWebP(imageDataUrl, metadata, 85);
      setWebpDataUrl(dataUrl);
      setWebpInfo(info);

      const wpName = (webpFilename || generateSeoFilename(metadata));
      const link   = document.createElement('a');
      link.href    = dataUrl;
      link.download = wpName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error('WebP conversion failed:', e);
    } finally {
      setIsConverting(false);
    }
  };

  const jpegKb = Math.round(
    ((imageDataUrl.split(',')[1]?.length ?? 0) * 3) / 4 / 1024
  );

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <h2 className="text-lg font-semibold mb-4 text-white">Step 6: Download</h2>

      {/* ── File info ── */}
      <div className="mb-5 p-3 bg-gray-900/60 rounded-lg border border-gray-700 text-sm flex items-center justify-between">
        <span className="text-gray-400">Format</span>
        <span className="text-white font-medium">JPEG · {jpegKb} KB</span>
      </div>

      {/* ── Primary: JPEG ── */}
      <button
        onClick={handleDownloadJpeg}
        disabled={isDownloading}
        className={`w-full py-4 rounded-lg font-semibold text-lg transition-all mb-3 ${
          showSuccess
            ? 'bg-green-600 text-white'
            : 'bg-accent hover:bg-accent/80 text-white'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isDownloading ? '⏳ Preparing…' : showSuccess ? '✅ Downloaded!' : '⬇️ Download JPEG'}
      </button>

      <p className="text-center text-gray-500 text-xs mb-4">
        Full EXIF + IPTC metadata · Perfect for Windows, Lightroom, CMS &amp; SEO crawlers
      </p>

      {/* ── Optional: WebP ── */}
      {metadata && (
        <div className="border-t border-gray-800 pt-4">
          <button
            onClick={handleDownloadWebP}
            disabled={isConverting}
            className="w-full py-3 rounded-lg font-medium text-sm border border-gray-700 text-gray-300 hover:border-accent hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isConverting ? '⏳ Converting…' : '🌐 Also download as WebP (web-optimised)'}
          </button>

          {webpInfo && (
            <p className="text-center text-gray-500 text-xs mt-2">
              {formatFileSize(webpInfo.originalSize)} → {formatFileSize(webpInfo.finalSize)}&nbsp;
              <span className="text-green-400">−{webpInfo.reduction}%</span>
              &nbsp;· XMP metadata embedded
            </p>
          )}

          <p className="text-center text-gray-600 text-xs mt-1">
            WebP metadata visible in Chrome / Lightroom · limited Windows Explorer support
          </p>
        </div>
      )}
    </div>
  );
}
