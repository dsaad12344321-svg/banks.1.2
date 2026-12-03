# Remotion Reels

This branch adds one shared Remotion composition and a video studio button to all three poster builders:

- Certificates: `/certificates-poster`
- Bank deposits: `/deposits-poster`
- Treasury bills: `/treasury-bills-poster`

## Preview and export

Each poster builder now has a **Create Reel** panel. The panel uses the same selected poster data and settings, shows an interactive Remotion Player preview, and exports a vertical MP4 (1080×1920, 30 FPS, H.264) in the browser using `@remotion/web-renderer`.

Browser export requires WebCodecs support. Current Remotion client-side rendering support includes Chrome 94+, Firefox 130+, and Safari 26+. H.264 availability can still depend on the browser and device.

## Remotion Studio

Install dependencies, then run:

```bash
npm install
npm run video:studio
```

The Remotion entry point is `src/remotion/index.ts`.

## Package versions

All Remotion packages are pinned to the same exact version (`4.0.547`) to avoid version mismatches.

## Notes

The first iteration focuses on animated layouts, text, bank logos, and data-driven scenes. Voiceover, licensed background music, and more elaborate transitions can be layered into the shared composition in a later iteration.
