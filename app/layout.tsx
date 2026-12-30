import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Marvel Universe Map (unofficial fan project)',
  description: 'Every Marvel film and Disney+ series as a 3D web: release order, story order and end-credit teases.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#03040c] text-slate-100 antialiased">{children}</body>
    </html>
  );
}
