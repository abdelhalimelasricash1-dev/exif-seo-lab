import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getCountryConfig } from '@/lib/countryConfigs';
import { buildGeminiPrompt } from '@/lib/geminiPrompt';
import { SEOMetadata } from '@/types';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    const groqApiKey = formData.get('groqApiKey') as string;
    const countryCode = formData.get('countryCode') as string;
    const customCity = formData.get('customCity') as string | null;
    const imageFile = formData.get('image') as File | null;

    if (!groqApiKey) {
      return NextResponse.json(
        { error: 'Groq API key is required' },
        { status: 400 }
      );
    }

    if (!countryCode) {
      return NextResponse.json(
        { error: 'Country code is required' },
        { status: 400 }
      );
    }

    if (!imageFile) {
      return NextResponse.json(
        { error: 'Image file is required' },
        { status: 400 }
      );
    }

    const imageType = imageFile.type || 'image/jpeg';
    
    const allowedTypes = ['image/jpeg', 'image/jpg'];
    if (!allowedTypes.includes(imageType)) {
      return NextResponse.json(
        { error: 'Only JPEG/JPG images are supported' },
        { status: 400 }
      );
    }

    const maxSize = 10 * 1024 * 1024;
    if (imageFile.size > maxSize) {
      return NextResponse.json(
        { error: 'Image size must be less than 10MB' },
        { status: 400 }
      );
    }

    const countryConfig = getCountryConfig(countryCode);
    if (!countryConfig) {
      return NextResponse.json(
        { error: 'Invalid country code' },
        { status: 400 }
      );
    }

    const imageBuffer = await imageFile.arrayBuffer();
    const imageBase64 = Buffer.from(imageBuffer).toString('base64');
    const imageDataUrl = `data:${imageType};base64,${imageBase64}`;

    const openai = new OpenAI({
      apiKey: groqApiKey,
      baseURL: 'https://api.groq.com/openai/v1',
    });

    const prompt = buildGeminiPrompt(countryConfig, customCity || undefined);

    const messages = [
      {
        role: 'system' as const,
        content: `You are an expert local SEO specialist. Return ONLY valid JSON with no markdown, no explanation. 
Required JSON schema:
{
  "title": "Max 60 chars - keyword-rich title",
  "description": "Max 160 chars - compelling meta description", 
  "altText": "Descriptive accessibility alt text",
  "tags": ["keyword1", "keyword2", "local_city", "category"],
  "subject": "Main subject/category",
  "author": "Generic creator name relevant to the image content, e.g. Travel Photographer, Local Business, Real Estate Photography",
  "copyright": "Copyright ${new Date().getFullYear()} - All rights reserved"
}`
      },
      {
        role: 'user' as const,
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: imageDataUrl } }
        ] as Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>
      }
    ];

    const response = await openai.chat.completions.create({
      model: 'meta-llama/llama-4-scout-17b-16e-instruct',
      messages: messages as OpenAI.Chat.ChatCompletionMessageParam[],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const responseText = response.choices[0]?.message?.content || '';

    if (!responseText) {
      return NextResponse.json(
        { error: 'Empty response from AI' },
        { status: 500 }
      );
    }

    let parsedMetadata: Partial<SEOMetadata>;
    try {
      parsedMetadata = JSON.parse(responseText);
    } catch {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return NextResponse.json(
          { error: 'Failed to parse AI response' },
          { status: 500 }
        );
      }
      try {
        const cleanedJson = jsonMatch[0].replace(/'/g, '"');
        parsedMetadata = JSON.parse(cleanedJson);
      } catch {
        return NextResponse.json(
          { error: 'Failed to parse AI response as JSON' },
          { status: 500 }
        );
      }
    }

    const metadata: SEOMetadata = {
      title: parsedMetadata.title || '',
      description: parsedMetadata.description || '',
      altText: parsedMetadata.altText || '',
      tags: Array.isArray(parsedMetadata.tags) ? parsedMetadata.tags : [],
      subject: parsedMetadata.subject || '',
      author: parsedMetadata.author || '',
      copyright: parsedMetadata.copyright || `Copyright ${new Date().getFullYear()} - All rights reserved`,
    };

    return NextResponse.json({
      metadata,
      imageDataUrl,
    });
  } catch (error) {
    console.error('Analysis error:', error);
    
    const errorMessage = error instanceof Error ? error.message : String(error);
    const lowerError = errorMessage.toLowerCase();
    
    if (lowerError.includes('api_key') || lowerError.includes('invalid api key') || lowerError.includes('authentication')) {
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401 }
      );
    }
    
    if (lowerError.includes('insufficient balance') || lowerError.includes('quota') || lowerError.includes('billing')) {
      return NextResponse.json(
        { error: 'Insufficient balance. Please add credits to your Groq account.' },
        { status: 402 }
      );
    }
    
    if (lowerError.includes('rate limit') || lowerError.includes('too many requests')) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait a moment and try again.' },
        { status: 429 }
      );
    }
    
    if (lowerError.includes('invalid image') || lowerError.includes('image format')) {
      return NextResponse.json(
        { error: 'Invalid image format. Please upload a valid JPEG image.' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: `Analysis failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}
