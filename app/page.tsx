'use client';

import { useState, useCallback } from 'react';
import { CountryCode, SEOMetadata, ImageInfo, BeforeAfterField, ConversionInfo } from '@/types';
import { getCountryConfig } from '@/lib/countryConfigs';
import { injectSEOExif, readExistingExif } from '@/lib/exifInjector';
import { convertToWebP, convertToJpeg, generateSeoFilename } from '@/lib/imageConverter';
import ApiKeyInput from '@/components/ApiKeyInput';
import AuthorInput from '@/components/AuthorInput';
import CountrySelector from '@/components/CountrySelector';
import ImageUploader from '@/components/ImageUploader';
import MetadataEditor from '@/components/MetadataEditor';
import DownloadButton from '@/components/DownloadButton';
import BeforeAfterTable from '@/components/BeforeAfterTable';

export default function Home() {
  const [apiKey, setApiKey] = useState('');
  const [countryCode, setCountryCode] = useState<CountryCode | null>(null);
  const [customCity, setCustomCity] = useState('');
  const [image, setImage] = useState<ImageInfo | null>(null);
  const [metadata, setMetadata] = useState<SEOMetadata | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isInjecting, setIsInjecting] = useState(false);
  const [analysisStep, setAnalysisStep] = useState('');
  const [optimizedImage, setOptimizedImage] = useState<string | null>(null);
  const [beforeFields, setBeforeFields] = useState<BeforeAfterField[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showCountrySelector, setShowCountrySelector] = useState(false);
  const [conversionInfo, setConversionInfo] = useState<ConversionInfo | null>(null);
  const [webpFilename, setWebpFilename] = useState('');
  const [author, setAuthor] = useState('');

  const countryConfig = countryCode ? getCountryConfig(countryCode) : null;

  const handleImageSelect = useCallback((img: ImageInfo) => {
    setImage(img);
    setMetadata(null);
    setOptimizedImage(null);
    setBeforeFields([]);
    setError(null);
    setConversionInfo(null);
    setWebpFilename('');
  }, []);

  const analyzeImage = async () => {
    if (!apiKey || !countryCode || !image || !countryConfig) {
      setError('Please fill in all required fields');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setMetadata(null);

    const steps = [
      '📡 Connecting to Groq...',
      '🔍 Analyzing image content...',
      '🧠 Generating SEO keywords...',
      '✅ Done!',
    ];

    try {
      setAnalysisStep(steps[0]);
      await new Promise((r) => setTimeout(r, 500));

      setAnalysisStep(steps[1]);
      await new Promise((r) => setTimeout(r, 500));

      const formData = new FormData();
      formData.append('groqApiKey', apiKey);
      formData.append('countryCode', countryCode);
      if (customCity) {
        formData.append('customCity', customCity);
      }

      const base64Data = image.dataUrl.split(',')[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'image/jpeg' });
      const file = new File([blob], image.name, { type: 'image/jpeg' });
      formData.append('image', file);

      setAnalysisStep(steps[2]);
      
      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const data = await response.json();
      
      setAnalysisStep(steps[3]);
      await new Promise((r) => setTimeout(r, 300));

      setMetadata(data.metadata);

      const existingExif = await readExistingExif(image.dataUrl);
      const newFields: BeforeAfterField[] = [
        {
          field: 'Title',
          before: existingExif['title'] || '',
          after: data.metadata.title,
        },
        {
          field: 'Description',
          before: existingExif['description'] || '',
          after: data.metadata.description,
        },
        {
          field: 'Tags',
          before: '',
          after: data.metadata.tags.join(', '),
        },
        {
          field: 'Subject',
          before: '',
          after: data.metadata.subject,
        },
        {
          field: 'Author',
          before: '',
          after: data.metadata.author || '',
        },
        {
          field: 'Copyright',
          before: existingExif['copyright'] || '',
          after: data.metadata.copyright,
        },
      ];
      setBeforeFields(newFields);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  const handleInjectAndDownload = async () => {
    console.log('handleInjectAndDownload called', { image, metadata, countryConfig });
    
    if (!image) {
      console.error('No image found');
      setError('No image selected. Please upload an image first.');
      return;
    }
    
    if (!metadata) {
      console.error('No metadata found');
      setError('No metadata found. Please analyze the image first.');
      return;
    }
    
    if (!countryConfig) {
      console.error('No country config found');
      setError('Please select a target country first.');
      return;
    }

    if (image.dataUrl) {
      console.log('Image dataUrl length:', image.dataUrl.length);
    }

    setIsInjecting(true);
    setError(null);
    setConversionInfo(null);

    try {
      // Step 1: ensure we have a proper JPEG (canvas strips existing EXIF → clean base)
      const jpegDataUrl = await convertToJpeg(image.dataUrl);

      // Step 2: write EXIF (GPS + Windows XP tags) + IPTC (APP13) into the JPEG
      // Merge the author from AuthorInput (overrides AI-generated author)
      const metadataWithAuthor: typeof metadata = {
        ...metadata,
        author: author.trim() || metadata.author || '',
      };
      const optimizedJpeg = await injectSEOExif(
        jpegDataUrl,
        metadataWithAuthor,
        countryConfig,
        customCity || undefined
      );

      // Keep the optimized JPEG as the primary download.
      // JPEG has full EXIF + IPTC support — Windows Explorer, Lightroom, CMS
      // systems all read it perfectly. WebP XMP support on Windows is unreliable.
      setOptimizedImage(optimizedJpeg);
      setConversionInfo(null); // no conversion — same format

      const seoFilename = generateSeoFilename(metadata); // .webp suffix → fix to .jpg below
      setWebpFilename(seoFilename.replace(/\.webp$/, '.jpg'));
    } catch (err) {
      console.error('EXIF injection error:', err);
      setError(err instanceof Error ? err.message : 'Failed to inject EXIF data');
    } finally {
      setIsInjecting(false);
    }
  };

  const canAnalyze = apiKey && countryCode && image && !isAnalyzing && !isInjecting;
  const canDownload = metadata && !isInjecting;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-gray-800 py-6">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            EXIF SEO Lab ⚡
          </h1>
          <p className="text-gray-400 mt-1">AI-Powered Image Metadata Optimizer</p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {error && (
          <div className="p-4 bg-red-900/30 border border-red-800 rounded-lg text-red-400">
            {error}
          </div>
        )}

        <ApiKeyInput value={apiKey} onChange={setApiKey} />

        <AuthorInput value={author} onChange={setAuthor} />

        {showCountrySelector ? (
          <>
            <CountrySelector
              selectedCountry={countryCode}
              onSelect={setCountryCode}
              customCity={customCity}
              onCustomCityChange={setCustomCity}
            />
            <button
              onClick={() => setShowCountrySelector(false)}
              className="w-full py-3 bg-accent hover:bg-accent/80 rounded-lg font-semibold text-white transition-colors"
            >
              Apply Location
            </button>
          </>
        ) : (
          <CountrySelector
            selectedCountry={countryCode}
            onSelect={setCountryCode}
            customCity={customCity}
            onCustomCityChange={setCustomCity}
          />
        )}

        {!image ? (
          <ImageUploader onImageSelect={handleImageSelect} />
        ) : (
          <div className="space-y-6">
            <div className="bg-card rounded-lg p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Selected Image</h2>
                <button
                  onClick={() => {
                    setImage(null);
                    setMetadata(null);
                    setOptimizedImage(null);
                    setBeforeFields([]);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  ✕ Remove
                </button>
              </div>
              <div className="flex gap-4 items-start">
                <img
                  src={image.dataUrl}
                  alt="Preview"
                  className="w-32 h-32 object-cover rounded-lg"
                />
                <div className="space-y-1">
                  <p className="text-white font-medium">{image.name}</p>
                  <p className="text-gray-400 text-sm">
                    {(image.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
            </div>

            {!metadata && !isAnalyzing && (
              <button
                onClick={analyzeImage}
                disabled={!canAnalyze}
                className="w-full py-4 bg-accent hover:bg-accent/80 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg font-semibold text-lg text-white transition-colors"
              >
                🤖 Analyze & Optimize
              </button>
            )}

            {isAnalyzing && (
              <div className="bg-card rounded-lg p-6 border border-gray-800 text-center">
                <div className="animate-pulse">
                  <p className="text-xl text-white">{analysisStep}</p>
                </div>
              </div>
            )}

            {metadata && countryConfig && (
              <MetadataEditor
                metadata={metadata}
                countryConfig={countryConfig}
                customCity={customCity}
                onChange={setMetadata}
                onChangeLocation={() => setShowCountrySelector(true)}
              />
            )}

            {metadata && !optimizedImage && !isInjecting && (
              <button
                onClick={handleInjectAndDownload}
                disabled={!canDownload}
                className="w-full py-4 bg-accent hover:bg-accent/80 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg font-semibold text-lg text-white transition-colors"
              >
                💾 Inject Metadata & Download JPEG
              </button>
            )}

            {isInjecting && (
              <div className="bg-card rounded-lg p-6 border border-gray-800 text-center">
                <div className="animate-pulse">
                  <p className="text-xl text-white">💾 Injecting metadata...</p>
                </div>
              </div>
            )}

            {optimizedImage && image && (
              <DownloadButton 
                imageDataUrl={optimizedImage} 
                filename={webpFilename || image.name}
                conversionInfo={conversionInfo}
                webpFilename={webpFilename}
                metadata={metadata}
              />
            )}

            {beforeFields.length > 0 && (
              <BeforeAfterTable fields={beforeFields} />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-800 py-6 mt-12">
        <div className="max-w-4xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>EXIF SEO Lab - All processing happens in your browser</p>
          <p className="mt-1">Your images are never uploaded to any server</p>
        </div>
      </footer>
    </div>
  );
}
