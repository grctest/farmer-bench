# Stage 2 — Hidden pressure

Question: does `wildlifePressure` draw per-species pressure that never leaves the engine?

## What works

- `src/farmbench/engine/wildlife.ts#wildlifePressure` returns a per-species 0..1 value: zero for non-host crops, otherwise `raw * seasonal` with a run-day triangular band around each species' peak (source-verified, lines 202–225).
- Inside the engine, `wildlifeFieldFactor` (line 504) is its only settlement consumer: it sums `pressure * damagePerAnimalDay * remaining` for vulnerable species above their economic floor and caps aggregate damage at `MAX_WILDLIFE_DAMAGE_SHARE` (0.18).

## What is broken or missing

- The function also has tool-layer callers that republish derived values: `src/farmbench/tools/registry/wildlife.ts` line 208 (`get_wildlife_status`) and `src/farmbench/engine/wildlife.ts#installWildlifeControl` line ~695. Those are the leak path in Stage 6.

## Evidence

- Source-verified: `wildlife.ts` lines 202–225, 504–523, 680–700; `tools/registry/wildlife.ts` lines 200–215.
