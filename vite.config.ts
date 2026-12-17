import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Bintang English — Belajar Bahasa Inggris Anak SD',
        short_name: 'Bintang English',
        description:
          'Aplikasi interaktif belajar bahasa Inggris untuk anak SD dengan flashcard suara, phonics, cerita, bicara, dan peringkat akun.',
        theme_color: '#4F46E5',
        background_color: '#FFFBF2',
        display: 'standalone',
        lang: 'id',
        icons: [
          {
            src: './icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
