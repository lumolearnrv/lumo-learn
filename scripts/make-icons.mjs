// Renders public/icon.svg to the PNG icons the PWA manifest needs.
import sharp from 'sharp'; import fs from 'node:fs';
const svg = fs.readFileSync('public/icon.svg');
fs.mkdirSync('public/icons', { recursive: true });
for (const s of [192, 512]) await sharp(svg, { density: 384 }).resize(s, s).png().toFile(`public/icons/icon-${s}.png`);
// maskable: icon on full-bleed background with safe padding
const pad = Math.round(512 * 0.14);
const inner = await sharp(svg, { density: 384 }).resize(512 - pad * 2, 512 - pad * 2).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#6d28d9' } }).composite([{ input: inner, left: pad, top: pad }]).png().toFile('public/icons/icon-maskable-512.png');
console.log('icons written');
