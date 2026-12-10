const sharp = require('sharp');
const path = require('path');

const svgForeground = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <!-- Heartbeat ECG line inside circle -->
  <circle cx="512" cy="512" r="300" fill="none" stroke="white" stroke-width="36"/>
  <polyline points="300,512 400,512 450,350 550,750 600,512 724,512" fill="none" stroke="white" stroke-width="36" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`;

const svgStandard = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="#2563eb"/>
  <circle cx="512" cy="512" r="300" fill="none" stroke="white" stroke-width="36"/>
  <polyline points="300,512 400,512 450,350 550,750 600,512 724,512" fill="none" stroke="white" stroke-width="36" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`;

async function generate() {
  const assetsDir = path.join(__dirname, 'assets');
  
  // 1. icon-foreground.png (Transparent background, white icon)
  await sharp(Buffer.from(svgForeground))
    .png()
    .toFile(path.join(assetsDir, 'icon-foreground.png'));
  console.log('Created icon-foreground.png');

  // 2. icon-background.png (Solid blue background)
  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: { r: 37, g: 99, b: 235, alpha: 1 } // #2563eb
    }
  })
  .png()
  .toFile(path.join(assetsDir, 'icon-background.png'));
  console.log('Created icon-background.png');

  // 3. icon.png (Standard fallback)
  await sharp(Buffer.from(svgStandard))
    .png()
    .toFile(path.join(assetsDir, 'icon.png'));
  console.log('Created icon.png');
}

generate().catch(console.error);
