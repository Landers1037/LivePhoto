# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Dev server (HMR at localhost:5173)
pnpm dev

# Type-check + build for production
pnpm build

# Preview production build
pnpm preview

# Lint all files
pnpm lint

# Install deps (uses pnpm, not npm)
pnpm install
```

No test framework is configured. Use `pnpm dev` and manual browser testing for validation.

## Architecture

**LivePhoto** — a particle visualization app that converts uploaded images into interactive particle effects. Built with React 19 + PixiJS 8 + Vite + Tailwind CSS + NextUI.

### Data flow

1. User uploads an image via `Controls.tsx` (NextUI modal panel)
2. `ParticleStage.tsx` receives the file and calls `sampleImageToParticles()` from `utils/imageSampling.ts`
3. Sampling draws the image to a hidden canvas, then iterates pixels at a step size determined by `density` config, producing an array of `ParticleData` (position + color)
4. Particle sprites (PixiJS Sprite objects) are created in a PixiJS `Container` with a shared shape texture (circle/square/triangle) tinted per-particle
5. A PixiJS ticker loop runs each frame: applies simplex-noise jitter, mouse-driven scatter force (pointer proximity pushes particles outward), and lerps particles back toward their `homeX/homeY` resting positions
6. Config changes (density, glow, shape, etc.) trigger partial or full rebuilds via `useEffect` dependencies

### Key files

- `src/main.tsx` — Entry point, wraps App in NextUIProvider
- `src/App.tsx` — Top-level state: holds `ParticleConfig`, orchestrates config persistence (load/save via localStorage)
- `src/components/ParticleStage.tsx` — PixiJS lifecycle: app init, particle creation, ticker loop (jitter + mouse scatter + recovery), window resize re-sampling, density change re-sampling, grid overlay, upload prompt overlay
- `src/components/Controls.tsx` — NextUI Modal with sliders/switches/select for all config params, upload/save/clear buttons
- `src/components/ToastCenter.tsx` — Notification toasts via `CustomEvent('notify')` and framer-motion AnimatePresence
- `src/utils/imageSampling.ts` — Canvas-based image pixel sampling into `ParticleData[]`, with max-particles cap (50k)
- `src/utils/storage.ts` — localStorage persistence for config (JSON) and image blob (base64 data URL). Handles QuotaExceededError
- `src/types.ts` — `ParticleConfig` interface and `ParticleShape` / `ParticleData` types

### Communication patterns

- Child-to-parent: custom events on `window` (`clear-image`, `save-image`, `notify`) rather than prop callbacks
- Config is passed as props to `ParticleStage` and `Controls`; refs (`cfgRef`) are used inside PixiJS ticker to avoid stale closures
- localStorage is the persistence layer — no backend or IndexedDB

### PixiJS specifics

- Uses imperative PixiJS API (not `@pixi/react` — that package was considered but `PixiApp.init()` is called directly in a `useEffect`)
- Shape textures are generated on canvas elements via `useShapeTexture()` hook (memoized by shape + size)
- Sprites are stored in a plain `PixiSprite[]` ref, not managed by React. Rebuilding means `container.removeChildren()` + new sprites
- GlowFilter from `@pixi/filter-glow` applied to the container
- Noise via `simplex-noise` v4 for smooth jitter displacement

### Config state

ParticleConfig lives in `App.tsx` as a single `useState`, passed down to `ParticleStage` and `Controls`. Changes trigger effects:
- `cfg.density` → full particle re-sampling (useEffect with `[cfg.density]` dep)
- `cfg.size` → texture size recalculation + sprite scale update in ticker
- `cfg.glowEnabled` / `cfg.glowStrength` → filter add/remove on container
- `cfg.shape` → shared texture swap on all sprites (useEffect on `[shapeTexture]`)
- `cfg.backgroundColor` → inline style on root div
- `cfg.showGrid` → CSS background overlay toggle
- `cfg.jitterAmplitude` → read from ref in ticker loop