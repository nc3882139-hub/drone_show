# DOTVERSE — Cinematic Particle Portrait Studio

DOTVERSE turns uploaded photographs into interactive, animated particle portraits in the browser. Processing is local, using Canvas image analysis and Three.js GPU rendering.

## Features

- Local JPG, JPEG, PNG, and WebP upload processing
- Adaptive, edge-aware image sampling and RGB preservation
- Three.js particle portrait rendering
- ASSEMBLE, EXPLOSION, REFORM, WAVE, FLOAT, ROTATE, and DRONE_SHOW animations
- Particle count, size, color, speed, and quality controls
- PNG capture of the rendered canvas
- Animated WebM capture with MediaRecorder
- Responsive dark creative-studio interface

## Technology stack

- React 19
- TypeScript
- Vite
- Three.js
- Zustand
- Canvas 2D API
- MediaRecorder / canvas captureStream

## Project architecture

- `src/components/Workspace.tsx` — studio workspace, upload flow, controls, and exports
- `src/engine/imageProcessor.ts` — image decoding and portrait sampling
- `src/engine/ParticleEngine.ts` — Three.js particle scene and animation modes
- `src/store/` — Zustand application state
- `src/types/` — shared TypeScript types
- `public/` — browser public assets

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## Environment configuration

DOTVERSE does not currently require environment variables. If integrations are added, copy `.env.example` and keep real values in a local `.env` file; never commit credentials.

## Usage

1. Upload a JPG, JPEG, PNG, or WebP portrait.
2. Adjust particle count, size, color, quality, and animation speed.
3. Select an animation and use Play/Pause/Reset/Replay.
4. Export the rendered canvas as PNG or record an animated WebM.

## Export support

PNG export captures the rendered canvas. WebM recording uses `captureStream` and `MediaRecorder`; available codecs and browser support vary. MP4 is not guaranteed and should not be assumed.

## Screenshots

Add application screenshots to `docs/screenshots/` and reference them here.

## Future improvements

- Automated portrait quality and export tests
- Optional local face-landmark enhancement
- Additional export formats and resolutions
- Additional background environments

## License

See [LICENSE](LICENSE).
