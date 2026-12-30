import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Marvel Universe Map',
    short_name: 'Marvel Map',
    description: 'Unofficial fan map of the Marvel films and series.',
    start_url: '/',
    display: 'standalone',
    background_color: '#03040c',
    theme_color: '#03040c',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
