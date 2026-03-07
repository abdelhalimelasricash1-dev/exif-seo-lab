import { SEOMetadata, CountryConfig } from '@/types';
import { injectIPTCIntoJpeg } from './iptcInjector';

declare global {
  interface Window {
    piexif: {
      load: (dataUrl: string) => Record<string, Record<number, unknown>>;
      dump: (exifObj: Record<string, Record<number, unknown>>) => string;
      insert: (exifStr: string, dataUrl: string) => string;
      ImageIFD: Record<string, number>;
      GPSIFD: {
        GPSLatitude: number;
        GPSLatitudeRef: number;
        GPSLongitude: number;
        GPSLongitudeRef: number;
      };
    };
  }
}

const toGPSRational = (coord: number): [[number, number], [number, number], [number, number]] => {
  const abs = Math.abs(coord);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = Math.round((minFloat - min) * 60 * 100);
  return [[deg, 1], [min, 1], [sec, 100]];
};

const ucs2encode = (str: string): number[] => {
  const utf16: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    utf16.push(code & 0xff);
    utf16.push((code >> 8) & 0xff);
  }
  utf16.push(0);
  utf16.push(0);
  return utf16;
};

export const injectSEOExif = async (
  imageDataUrl: string,
  metadata: SEOMetadata,
  countryConfig: CountryConfig,
  customCity?: string
): Promise<string> => {
  if (!imageDataUrl) {
    throw new Error('Image data URL is required');
  }
  
  if (!metadata) {
    throw new Error('Metadata is required');
  }
  
  if (!countryConfig) {
    throw new Error('Country configuration is required');
  }
  
  const piexifjs = (await import('piexifjs')).default;

  // Always start with a clean EXIF object.
  // Loading existing EXIF can pull in unknown/proprietary tags that
  // piexifjs cannot serialize back (dump() crashes on tag not in its
  // dictionary: "Cannot read properties of undefined (reading 'type')").
  const zeroth: Record<number, unknown> = {};
  const gps: Record<number, unknown>    = {};

  const exifObj: Record<string, Record<number, unknown> | null> = {
    '0th': zeroth,
    'Exif': {},
    'GPS': gps,
    '1st': {},
    'thumbnail': null,
  };

  zeroth[piexifjs.ImageIFD.ImageDescription] = metadata.description;
  zeroth[piexifjs.ImageIFD.Copyright]        = metadata.copyright;
  if (metadata.author) {
    zeroth[piexifjs.ImageIFD.Artist] = metadata.author;
  }

  zeroth[piexifjs.ImageIFD.XPTitle]    = ucs2encode(metadata.title);
  zeroth[piexifjs.ImageIFD.XPKeywords] = ucs2encode(metadata.tags.join('; '));
  zeroth[piexifjs.ImageIFD.XPSubject]  = ucs2encode(metadata.subject);
  zeroth[piexifjs.ImageIFD.XPComment]  = ucs2encode(metadata.altText);

  let lat = countryConfig.gps.lat;
  let lng = countryConfig.gps.lng;

  if (customCity && customCity.trim()) {
    const cityCoords = getCityCoordinates(customCity, countryConfig.code);
    if (cityCoords) {
      lat = cityCoords.lat;
      lng = cityCoords.lng;
    }
  }

  gps[piexifjs.GPSIFD.GPSLatitude]    = toGPSRational(lat);
  gps[piexifjs.GPSIFD.GPSLatitudeRef] = lat >= 0 ? 'N' : 'S';
  gps[piexifjs.GPSIFD.GPSLongitude]    = toGPSRational(lng);
  gps[piexifjs.GPSIFD.GPSLongitudeRef] = lng >= 0 ? 'E' : 'W';

  const exifStr = piexifjs.dump(exifObj as Record<string, Record<number, unknown>>);
  const exifImageDataUrl = piexifjs.insert(exifStr, imageDataUrl);

  // Inject IPTC metadata (APP13 segment) into the JPEG binary.
  // IPTC is read by CMS platforms, stock photo sites, and many search engines
  // independently of EXIF, so we write both standards into the same file.
  const finalDataUrl = injectIPTCIntoJpeg(exifImageDataUrl, metadata);

  return finalDataUrl;
};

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

const getCityCoordinates = (city: string, countryCode: string): { lat: number; lng: number } | null => {
  const normalizedCity = city.toLowerCase().trim();
  const countryCities = cityCoordinates[countryCode];
  
  if (countryCities) {
    for (const [key, coords] of Object.entries(countryCities)) {
      if (normalizedCity.includes(key) || key.includes(normalizedCity)) {
        return coords;
      }
    }
  }
  
  return null;
};

export const readExistingExif = async (imageDataUrl: string): Promise<Record<string, string>> => {
  if (!imageDataUrl) {
    return {};
  }
  
  const piexifjs = (await import('piexifjs')).default;
  
  try {
    const exifObj = piexifjs.load(imageDataUrl);
    const result: Record<string, string> = {};
    
    if (exifObj['0th']) {
      const zero = exifObj['0th'];
      if (zero[piexifjs.ImageIFD.ImageDescription]) {
        result['description'] = String(zero[piexifjs.ImageIFD.ImageDescription]);
      }
      if (zero[piexifjs.ImageIFD.Copyright]) {
        result['copyright'] = String(zero[piexifjs.ImageIFD.Copyright]);
      }
    }
    
    return result;
  } catch {
    return {};
  }
};
