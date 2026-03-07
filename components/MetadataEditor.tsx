'use client';

import { SEOMetadata, CountryConfig } from '@/types';
import { useState } from 'react';

const cityCoordinates: Record<string, Record<string, { lat: number; lng: number }>> = {
  IT: {
    'rome': { lat: 41.9028, lng: 12.4964 },
    'roma': { lat: 41.9028, lng: 12.4964 },
    'milan': { lat: 45.4642, lng: 9.1900 },
    'milano': { lat: 45.4642, lng: 9.1900 },
    'naples': { lat: 40.8518, lng: 14.2681 },
    'napoli': { lat: 40.8518, lng: 14.2681 },
    'florence': { lat: 43.7696, lng: 11.2558 },
    'firenze': { lat: 43.7696, lng: 11.2558 },
    'venice': { lat: 45.4408, lng: 12.3155 },
    'venezia': { lat: 45.4408, lng: 12.3155 },
  },
  SA: {
    'riyadh': { lat: 24.7136, lng: 46.6753 },
    'الرياض': { lat: 24.7136, lng: 46.6753 },
    'jeddah': { lat: 21.5433, lng: 39.1728 },
    'جدة': { lat: 21.5433, lng: 39.1728 },
    'mecca': { lat: 21.3891, lng: 39.8579 },
    'makkah': { lat: 21.3891, lng: 39.8579 },
    'مكة': { lat: 21.3891, lng: 39.8579 },
  },
  MA: {
    'casablanca': { lat: 33.5731, lng: -7.5898 },
    'الدار البيضاء': { lat: 33.5731, lng: -7.5898 },
    'marrakech': { lat: 31.6295, lng: -7.9811 },
    'مراكش': { lat: 31.6295, lng: -7.9811 },
    'rabat': { lat: 34.0209, lng: -6.8416 },
    'الرباط': { lat: 34.0209, lng: -6.8416 },
  },
  ES: {
    'madrid': { lat: 40.4168, lng: -3.7038 },
    'barcelona': { lat: 41.3851, lng: 2.1734 },
    'valencia': { lat: 39.4699, lng: -0.3763 },
    'seville': { lat: 37.3891, lng: -5.9845 },
    'sevilla': { lat: 37.3891, lng: -5.9845 },
  },
  FR: {
    'paris': { lat: 48.8566, lng: 2.3522 },
    'lyon': { lat: 45.7640, lng: 4.8357 },
    'marseille': { lat: 43.2965, lng: 5.3698 },
    'nice': { lat: 43.7102, lng: 7.2620 },
  },
  US: {
    'new york': { lat: 40.7128, lng: -74.0060 },
    'los angeles': { lat: 34.0522, lng: -118.2437 },
    'chicago': { lat: 41.8781, lng: -87.6298 },
    'houston': { lat: 29.7604, lng: -95.3698 },
    'miami': { lat: 25.7617, lng: -80.1918 },
  },
  DE: {
    'berlin': { lat: 52.5200, lng: 13.4050 },
    'munich': { lat: 48.1351, lng: 11.5820 },
    'münchen': { lat: 48.1351, lng: 11.5820 },
    'hamburg': { lat: 53.5511, lng: 9.9937 },
    'frankfurt': { lat: 50.1109, lng: 8.6821 },
    'cologne': { lat: 50.9375, lng: 6.9603 },
    'köln': { lat: 50.9375, lng: 6.9603 },
  },
  AE: {
    'dubai': { lat: 25.2048, lng: 55.2708 },
    'abu dhabi': { lat: 24.4539, lng: 54.3773 },
    'abu dhabhi': { lat: 24.4539, lng: 54.3773 },
    'أبوظبي': { lat: 24.4539, lng: 54.3773 },
    'sharjah': { lat: 25.3463, lng: 55.4209 },
  },
};

const getCoordinates = (customCity: string, countryConfig: CountryConfig): { lat: number; lng: number } => {
  let lat = countryConfig.gps.lat;
  let lng = countryConfig.gps.lng;

  if (customCity && customCity.trim()) {
    const normalizedCity = customCity.toLowerCase().trim();
    const countryCities = cityCoordinates[countryConfig.code];
    
    if (countryCities) {
      for (const [key, coords] of Object.entries(countryCities)) {
        if (normalizedCity.includes(key) || key.includes(normalizedCity)) {
          lat = coords.lat;
          lng = coords.lng;
          break;
        }
      }
    }
  }

  return { lat, lng };
};

interface MetadataEditorProps {
  metadata: SEOMetadata;
  countryConfig: CountryConfig;
  customCity: string;
  onChange: (metadata: SEOMetadata) => void;
  onChangeLocation?: () => void;
}

export default function MetadataEditor({
  metadata,
  countryConfig,
  customCity,
  onChange,
  onChangeLocation,
}: MetadataEditorProps) {
  const [newTag, setNewTag] = useState('');

  const handleChange = (field: keyof SEOMetadata, value: string | string[]) => {
    onChange({ ...metadata, [field]: value });
  };

  const addTag = () => {
    const tag = newTag.trim().toLowerCase();
    if (tag && !metadata.tags.includes(tag)) {
      handleChange('tags', [...metadata.tags, tag]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    handleChange('tags', metadata.tags.filter((tag) => tag !== tagToRemove));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  const seoScore = calculateSeoScore(metadata);

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-white">Step 5: Review & Edit</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">SEO Score:</span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <span
                key={star}
                className={`text-lg ${
                  star <= seoScore ? 'text-yellow-400' : 'text-gray-700'
                }`}
              >
                ★
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <span className="px-3 py-1 bg-accent/20 text-accent rounded-full text-sm">
            📍 {customCity || countryConfig.name}, {countryConfig.flag}
          </span>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-sm text-gray-400">Title</label>
            <span className={`text-xs ${metadata.title.length > 60 ? 'text-red-400' : 'text-gray-500'}`}>
              {metadata.title.length}/60
            </span>
          </div>
          <input
            type="text"
            value={metadata.title}
            onChange={(e) => handleChange('title', e.target.value)}
            maxLength={60}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-sm text-gray-400">Description</label>
            <span className={`text-xs ${metadata.description.length > 160 ? 'text-red-400' : 'text-gray-500'}`}>
              {metadata.description.length}/160
            </span>
          </div>
          <textarea
            value={metadata.description}
            onChange={(e) => handleChange('description', e.target.value)}
            maxLength={160}
            rows={3}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-accent resize-none"
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-1">
            Author
            <span className="ml-2 text-xs text-gray-600">→ EXIF Artist · IPTC By-line · XMP dc:creator</span>
          </label>
          <input
            type="text"
            value={metadata.author || ''}
            onChange={(e) => handleChange('author', e.target.value)}
            placeholder="e.g. MyShopName on Etsy, example.com, John Doe Photography"
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent"
          />
          <p className="text-xs text-gray-600 mt-1">Used by Google Images and stock platforms to identify the creator</p>
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-2">Tags/Keywords</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {metadata.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 bg-gray-800 text-gray-300 rounded-full text-sm flex items-center gap-1"
              >
                {tag}
                <button
                  onClick={() => removeTag(tag)}
                  className="text-gray-500 hover:text-red-400"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Add a keyword..."
              className="flex-1 px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <button
              onClick={addTag}
              className="px-4 py-2 bg-accent hover:bg-accent/80 text-white rounded-lg transition-colors"
            >
              Add
            </button>
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-1">Subject/Category</label>
          <input
            type="text"
            value={metadata.subject}
            onChange={(e) => handleChange('subject', e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div>
          <label className="text-sm text-gray-400 block mb-1">Copyright</label>
          <input
            type="text"
            value={metadata.copyright}
            onChange={(e) => handleChange('copyright', e.target.value)}
            className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <GPSLocationPreview 
          customCity={customCity} 
          countryConfig={countryConfig} 
          onChangeLocation={onChangeLocation}
        />
      </div>
    </div>
  );
}

function calculateSeoScore(metadata: SEOMetadata): number {
  let score = 0;
  if (metadata.title.length > 0 && metadata.title.length <= 60) score += 1;
  if (metadata.description.length > 0 && metadata.description.length <= 160) score += 1;
  if ((metadata.author || '').length > 0) score += 1;
  if (metadata.tags.length >= 3) score += 1;
  if (metadata.subject.length > 0) score += 1;
  return score;
}

interface GPSLocationPreviewProps {
  customCity: string;
  countryConfig: CountryConfig;
  onChangeLocation?: () => void;
}

function GPSLocationPreview({ customCity, countryConfig, onChangeLocation }: GPSLocationPreviewProps) {
  const [copied, setCopied] = useState(false);
  const coords = getCoordinates(customCity, countryConfig);
  
  const latFormatted = coords.lat.toFixed(6);
  const lngFormatted = coords.lng.toFixed(6);
  
  const coordinatesString = `${latFormatted}, ${lngFormatted}`;
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(coordinatesString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };
  
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.01}%2C${coords.lat - 0.01}%2C${coords.lng + 0.01}%2C${coords.lat + 0.01}&layer=mapnik&marker=${coords.lat}%2C${coords.lng}`;
  
  return (
    <div className="mt-6 p-4 bg-gray-900/50 rounded-lg border border-gray-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white">GPS Location Preview</h3>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded transition-colors"
        >
          {copied ? (
            <>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy
            </>
          )}
        </button>
      </div>
      
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 w-20">Latitude:</span>
          <span className="text-sm font-mono text-white">{latFormatted}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 w-20">Longitude:</span>
          <span className="text-sm font-mono text-white">{lngFormatted}</span>
        </div>
      </div>
      
      <div className="mb-3 rounded overflow-hidden border border-gray-700">
        <iframe
          title="Location Map"
          width="100%"
          height="120"
          frameBorder="0"
          src={mapUrl}
          style={{ filter: 'invert(90%) hue-rotate(180deg)' }}
        />
      </div>
      
      {onChangeLocation && (
        <button
          onClick={onChangeLocation}
          className="text-sm text-accent hover:text-accent/80 underline"
        >
          Change Location
        </button>
      )}
    </div>
  );
}
