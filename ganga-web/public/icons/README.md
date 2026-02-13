# PWA Icons

Since image generation is unavailable, you can create icons manually:

## Option 1: Use Online Tool
1. Go to https://realfavicongenerator.net/
2. Upload the favicon.svg from public/
3. Generate all icon sizes
4. Download and extract to public/icons/

## Option 2: Use ImageMagick (if installed)
```bash
# Convert SVG to PNG icons
magick convert -background none -resize 192x192 public/favicon.svg public/icons/icon-192.png
magick convert -background none -resize 512x512 public/favicon.svg public/icons/icon-512.png
```

## Required Icons
- icon-192.png (192x192)
- icon-512.png (512x512)

For now, the PWA will use the SVG favicon as a fallback.
