# Stage 2 — Hidden pressure

## Question

Does `wildlifePressure` draw per-species pressure that never leaves the engine?

## Intended contract

`lat.md/precision-agronomy.md#Vertebrate pests:59-71`: seeded hidden pressure exists per species and drives damage without being published.

## Evidence

- **Source-verified:** `src/farmbench/engine/wildlife.ts#wildlifePressure:197-225` returns a per-species `Record<WildlifeId, number>` from the isolated `wildlife` stream. Its live callers are all *inside the engine*: `wildlifeObservation:233`, `wildlifeFieldFactor:438` (real damage), and the tool `scout_wildlife` only via `wildlifeObservation` (`tools/registry/wildlife.ts:58`).
- **Source-verified:** `wildlifeFieldFactor:430-462` applies hidden pressure to yield whenever a field has a `wildlife` seam and the species is in its vulnerability window, with `economicThresholdPressure` as a floor (`:450-456`). Damage is real yield impact, not a notice.
- **Runtime-probed (engine-level, synthetic cropped field day 180):** seed 1 hidden truth `{deer:.15, goose:.25, crow:.09, vole:0, rabbit:0}`; seed 2 `{deer:.3, goose:.08, crow:.01, vole:0, rabbit:0}`. No dispatcher tool returned these objects (Stage 6).

## Verdict

**Works.** Hidden pressure is private, seed-addressed, and feeds a real yield multiplier. No finding at this stage.
