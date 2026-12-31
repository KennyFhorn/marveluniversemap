import Script from "next/script";
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://marveluniversemap.vercel.app'),
  openGraph: { type: 'website', siteName: 'Marvel Universe Map', url: '/' },
  twitter: { card: 'summary_large_image' },
  title: 'Marvel Universe Map (unofficial fan project)',
  description: 'Every Marvel film and Disney+ series as a 3D web: release order, story order and end-credit teases.',
  applicationName: 'Marvel Map',
  appleWebApp: { capable: true, title: 'Marvel Map', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = { themeColor: '#03040c' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#03040c] text-slate-100 antialiased">{children}
        <Script src="/_vercel/insights/script.js" />
      </body>
    </html>
  );
}
