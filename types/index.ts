export interface CountryConfig {
  code: string;
  name: string;
  flag: string;
  language: string;
  searchEngine: string;
  localKeywordStyle: string;
  seoTips: string;
  gps: {
    lat: number;
    lng: number;
  };
}

export interface SEOMetadata {
  title: string;
  description: string;
  altText: string;  // kept for backwards compat, written to XPComment
  tags: string[];
  subject: string;
  copyright: string;
  author: string;   // EXIF Artist + IPTC By-line + XMP dc:creator
}

export interface BeforeAfterField {
  field: string;
  before: string;
  after: string;
}

export interface ConversionInfo {
  originalFormat: string;
  finalFormat: string;
  originalSize: number;
  finalSize: number;
  reduction: number;
}

export interface ImageInfo {
  name: string;
  size: number;
  dataUrl: string;
  originalFormat?: string;
}

export type CountryCode = 'IT' | 'SA' | 'MA' | 'ES' | 'FR' | 'US' | 'DE' | 'AE';

export interface AppState {
  apiKey: string;
  countryCode: CountryCode | null;
  customCity: string;
  image: ImageInfo | null;
  metadata: SEOMetadata | null;
  isAnalyzing: boolean;
  isInjecting: boolean;
  analysisStep: string;
  optimizedImage: string | null;
  beforeFields: BeforeAfterField[];
}
