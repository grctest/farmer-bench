# Stage 2 — Hidden pressure

## Contract

Per-species pressure is seeded and field-addressed and never leaves the engine.

## Implementation and live-caller chain

`wildlifePressure` (`engine/wildlife.ts:197-224`) draws `uniform(seed,'wildlife',clock.day,phase,index)`, zeroes non-host crops, applies a seasonal band, and rounds to 0.01. Callers are only `wildlifeObservation:233` and `wildlifeFieldFactor:438` — both inside `engine/wildlife.ts`.

## Evidence

- **source-verified:** `grep` of `src/` finds no tool/alert caller of `wildlifePressure`.
- **runtime-probed:** seed 1 field/corn produced `{deer:0,goose:0,crow:0,vole:0.13,rabbit:0}`.

## Verdict

**Works.** Hidden truth is engine-private and drives damage via `wildlifeFieldFactor:430-462`. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
