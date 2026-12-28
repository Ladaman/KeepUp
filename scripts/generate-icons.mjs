// Renders the PWA icons in public/ from the SVG sources in icons/.
// Run with: npm run icons
import { copyFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const rounded = 'icons/logo.svg';
const fullBleed = 'icons/logo-full-bleed.svg';

const outputs = [
  { src: rounded, size: 64, file: 'public/pwa-64x64.png' },
  { src: rounded, size: 192, file: 'public/pwa-192x192.png' },
  { src: rounded, size: 512, file: 'public/pwa-512x512.png' },
  { src: fullBleed, size: 512, file: 'public/maskable-icon-512x512.png' },
  { src: fullBleed, size: 180, file: 'public/apple-touch-icon-180x180.png' },
];

await mkdir('public', { recursive: true });
for (const { src, size, file } of outputs) {
  await sharp(src, { density: 384 }).resize(size, size).png().toFile(file);
  console.log(`wrote ${file}`);
}
await copyFile(rounded, 'public/favicon.svg');
console.log('wrote public/favicon.svg');
