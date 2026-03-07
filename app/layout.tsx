import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'EXIF SEO Lab ⚡ - AI-Powered Image Metadata Optimizer',
  description: 'Optimize your images with AI-generated SEO metadata using Gemini Vision. Inject GPS coordinates and keyword-rich EXIF data for better search rankings.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background">
        {children}
      </body>
    </html>
  );
}
