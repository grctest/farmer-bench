# Farmstead scene - SVG quality upgrade

> **Superseded.** The SVG farmstead was retired in favour of the CSS/DOM Farmstead Board. See [10-visual-direction.md](10-visual-direction.md). This file is kept as the record of the earlier attempt and its verification method.

## Problem

The map was technically an SVG but read as a wireframe: a flat grey field box, lollipop trees and a rectangle barn, with ASCII chrome around it. The requested quality bar is the splash illustration: a soft, flat, layered farmstead that feels like a place.

## Composition

ViewBox `100 x 60`, drawn in layers, all decorative layers `aria-hidden`:

1. **Ground**: season-tinted base (spring lime, summer amber, fall orange, winter sky).
2. **Sky**: pale band with a sun (amber glow) or a crescent moon, clouds, birds.
3. **Hills**: two overlapping emerald silhouettes.
4. **Farmyard** (left): farmhouse with roof, chimney, door and windows; barn with roof, hayloft and cross-braced doors; silo with dome and bands; windmill with four blades.
5. **Orchard**: a 3 x 2 grid of small trees.
6. **Pond**: blob with a highlight, ducks and reeds.
7. **Path** and **tractor with trailer**.
8. **Fence** and grazing animals.
9. **Fields** (right, acre-proportional): each field is soil with crop-coloured rows clipped to its shape, or the furrow pattern when fallow; labels carry a background halo.
10. **Herd paddocks**: one pen per herd (up to four) with a sheep or cow silhouette, species glyph and head count.
11. **Apiary**: hive boxes with a `BEE` label.

## Honesty rules

- The scene is scenery. Only the field shapes, acre labels, paddocks and hives derive from data, and those carry their numbers in text.
- Colours are never the only carrier: the crop legend names every field colour, the paddock shows a glyph and a head count, and the field label prints the crop.

## Verification without a browser

No browser is available in this environment, so the scene was rasterized with `sharp` and inspected two ways:

- **Pixel sampling** at known unit coordinates confirmed that each layer paints the expected colour (sky, sun, pond, pens, ground).
- **An ASCII colour map** (downsample to 110 x 54, classify each pixel by hue/value into a letter palette) was used to read the composition back as text and check placement and overlap.

Two rasterizer limitations were worked around for the preview only: librsvg ignores CSS `@layer` blocks, and it does not resolve `oklch()` or `color-mix()`. The preview script unwraps layers and pre-resolves those values; nothing in the app changed for this.

Not verified: a human look at the rendered image, and browser-specific SVG quirks. The component's structure is covered by `farm-board.test.ts` and typecheck.
