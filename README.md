# DOROHEDORO — Winter Folio 3D Diorama

Interactive isometric 3D diorama of *Dorohedoro* (Vol. XXII, Ch. 151) built with **Astro**, **Three.js**, and **Blender**.

## Features
- Interactive isometric 3D `.glb` diorama (`public/models/dorohedoro_diorama_lowres.glb`) with baked cross-object ambient occlusion vertex colors
- Bookish archival back-wall panes: manga bookplate (`DOROHEDORO / ドロヘドロ`) on the left and live hover field notes on the right
- Click-to-focus smooth camera transitions with character/scene inspection cards and color swatches
- Dual-layer drifting snowfall, flickering warm kamakura hearth glow, and toggleable original manga plate reference

## Local Development

```bash
pnpm install
pnpm dev
```

## Production Build

```bash
pnpm build
pnpm preview
```
