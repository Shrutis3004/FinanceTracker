// Build the app icons from a source PNG, cropped into a clean circle, no dark shadow.
// Run: node scripts/make-icons.js
const sharp = require('sharp');
const path = require('path');

const ASSETS = path.join(__dirname, '..', 'assets');
const SOURCE = path.join(ASSETS, 'source-logo.png');

const roundedSquareMask = (size) => {
  const r = Math.round(size * 0.22); // iOS-style rounded corners
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
       <rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="#fff"/>
     </svg>`
  );
};

async function buildIcon(size) {
  // Resize source to fully cover the canvas, then mask with a rounded square so
  // the result has clean transparent corners (no dark frame).
  const resized = await sharp(SOURCE)
    .resize(size, size, { fit: 'cover', position: 'centre' })
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .ensureAlpha()
    .png()
    .toBuffer();
  return sharp(resized)
    .composite([{ input: roundedSquareMask(size), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function build() {
  const targets = [
    { name: 'icon.png',          size: 1024 },
    { name: 'adaptive-icon.png', size: 1024 },
    { name: 'splash-icon.png',   size: 1024 },
    { name: 'favicon.png',       size: 64 },
  ];
  for (const t of targets) {
    const buf = await buildIcon(t.size);
    const out = path.join(ASSETS, t.name);
    await sharp(buf).toFile(out);
    console.log('wrote', out);
  }
}

build().catch((e) => { console.error(e); process.exit(1); });
