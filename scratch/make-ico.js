const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const svgFile = path.join(__dirname, '../public/favicon.svg');
const outputFile = path.join(__dirname, '../src/app/favicon.ico');

async function convert() {
  // Convert SVG to 32x32 PNG buffer with transparent background mapping
  const pngBuffer = await sharp(svgFile)
    .resize(32, 32)
    .png()
    .toBuffer();

  // Create ICO header (6 bytes)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved (must be 0)
  header.writeUInt16LE(1, 2); // Image type (1 = icon)
  header.writeUInt16LE(1, 4); // Number of images (1)

  // Create Icon Directory Entry (16 bytes)
  const entry = Buffer.alloc(16);
  entry.writeUInt8(32, 0); // Width (32px)
  entry.writeUInt8(32, 1); // Height (32px)
  entry.writeUInt8(0, 2); // Color palette (0 for no palette)
  entry.writeUInt8(0, 3); // Reserved (must be 0)
  entry.writeUInt16LE(1, 4); // Color planes (1)
  entry.writeUInt16LE(32, 6); // Bits per pixel (32 bits for RGBA)
  entry.writeUInt32LE(pngBuffer.length, 8); // Size of the PNG image data
  entry.writeUInt32LE(22, 12); // Offset from file start (6 + 16 = 22)

  // Combine header, entry, and the PNG payload
  const icoBuffer = Buffer.concat([header, entry, pngBuffer]);

  // Write to destination
  fs.writeFileSync(outputFile, icoBuffer);
  console.log('Successfully generated DiaTracker favicon.ico at src/app/favicon.ico!');
}

convert().catch(console.error);
