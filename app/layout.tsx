import type { Metadata, Viewport } from 'next';
import { Inter, Fraunces, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  axes: ['opsz', 'SOFT', 'WONK'],
});
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

// Force a light appearance: tell the UA the page is light-only (defeats
// Chrome/Edge "Auto Dark Mode for Web Contents") and lock out Dark Reader.
export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f7fbf3',
};

export const metadata: Metadata = {
  title: 'ATP · Brand Enrichment',
  description: 'Lead board for brand enrichment — upload, map, enrich.',
  other: { 'darkreader-lock': 'true' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} ${jetbrains.variable}`}
      style={{ colorScheme: 'light' }}
    >
      <body className="grain">{children}</body>
    </html>
  );
}
