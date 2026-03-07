import { CountryConfig } from '@/types';

export const buildGeminiPrompt = (countryConfig: CountryConfig, customCity?: string): string => {
  const year = new Date().getFullYear();
  
  let prompt = `You are an expert local SEO specialist targeting ${countryConfig.name}.
Target search engine: ${countryConfig.searchEngine}
Output language: ${countryConfig.language}`;

  if (customCity && customCity.trim()) {
    prompt += `\nFocus specifically on the city: ${customCity.trim()}`;
  }

  prompt += `

Analyze this image carefully and return ONLY a valid JSON object with no markdown:

{
  'title': 'Max 60 chars - keyword-rich title in ${countryConfig.language}',
  'description': 'Max 160 chars - compelling meta description in ${countryConfig.language}',
  'altText': 'Descriptive accessibility alt text in ${countryConfig.language}',
  'tags': ['keyword1', 'keyword2', 'local_city', 'category', 'niche_term'],
  'subject': 'Main subject/category in ${countryConfig.language}',
  'copyright': 'Copyright ${year} - All rights reserved'
}

SEO rules for ${countryConfig.name}:
- ${countryConfig.localKeywordStyle}
- ${countryConfig.seoTips}
- Think about what LOCAL users in ${countryConfig.name} type in ${countryConfig.searchEngine}
- Use high-intent, location-specific keywords naturally
- Return ONLY the JSON object, no explanation, no markdown blocks`;

  return prompt;
};
