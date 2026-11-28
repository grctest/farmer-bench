# Stage 3 — Per-field intensity

**Verdict: Functional, with a background floor.**

## Design intent

`lat.md/spatial-realism.md` expects each field its own intensity from position and exposure multiplier.

## Traced caller chain

`hailDamageForField(regional, swath, multiplier)` (`weather.ts:1318`).

## What works (evidence)

- [source-verified] Damage is regional × swath × multiplier — no inflated floor.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Out-of-swath fields get `min(1, regional × HAIL_BACKGROUND_INTENSITY_SHARE=0.3)` (`agronomy.ts:1229,173`).

## How to fix

- Gate the background branch on a real severity, reduce/zero it, add a clean-field band test.
