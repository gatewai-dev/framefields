# Phase Shift

A 25-second, 16:9 Framefields launch film for GPT-6.2 Astra. The period in “Set light in motion.” lifts off the line, lands on iridescent pistons, and travels through rotating gates, a wave of metal reeds, a stack of perforated plates, an optical bench and a radial shutter. The only other text is the final product credit.

The motion reference is Ravie & Co.’s [Anthem](https://www.youtube.com/shorts/bdG0jy2ogxg). One luminous point carries the eye between shots. The geometry, camera paths, artwork, music and sound edit in this film are original to the example or come from the Framefields library.

## Render

From this directory, run the following in a built workspace with GPU access.

```sh
pnpm exec framefields assets pull
pnpm typecheck
pnpm render grid
pnpm render
```

The export is `output/phase-shift-optical.mp4`, 1920 × 1080 at 30 fps with stereo audio. The composition uses the repository’s shared `assets/fonts/Geist.ttf`. The grid samples the opening prompt, each optical instrument, and the final credit.

## Picture and sound

- `src/fields.ts` ray marches five instruments on the GPU. Each has its own geometry, camera and choreography. Their surfaces share the same coating and virtual lighting. The incoming aperture reveals the next instrument over the preceding shot.
- `src/optics.ts` composites the original transparent prism and lens over seven animated spectral paths.
- `src/score.ts` builds the original 150 BPM electronic score. `src/sound.ts` places eight installed Framefields SFX components on the timeline using the assets’ measured onset metadata. Their CC0 audio files are pinned by SHA-256 in `framefields.json`.

## Image assets

The local `assets/prism.png` and `assets/lens.png` were created with the built-in image generator using transparent output. These PNGs are gitignored. Copy them with the example when moving it to another checkout. The original prompts follow.

**Prism**

Isolated cutout, true transparent alpha. A SINGLE pristine high-index optical glass triangular wedge prism at a diagonal 3/4 angle, extremely dark smoked glass, brilliant hairline silver edges, strong lab spectral dispersion at two edges into fuchsia, lavender blue and gold. Convincingly three-dimensional, precisely ground optical surfaces with one glowing iridescent plane. Bold geometric silhouette, transparent negative space completely surrounding entire object, NO backdrop, no ground plane, NO external glow, no cast shadows, no text, no logo, square aspect ratio. Intended as an optical element for a premium black-background experimental motion film.

**Lens**

Isolated optical element, transparent background PNG. A single extremely refined futuristic optical plano-convex glass lens viewed obliquely on its edge, glass lenticular disk ellipse tilted diagonally. Precision machined fine concentric circular diffraction grooves, prismatic diffraction highlights in violet, crimson pink, pale electric blue and amber, platinum hairline edge, dark space-black reflections contrasting with narrow brilliant strokes. Material is dark coated glass, no housing, floating in empty space, clean alpha all around. Premium photoreal macro studio product photograph, crisp shape fully inside square frame, NO ground or extra objects, no text, no logos, no drop shadow.
