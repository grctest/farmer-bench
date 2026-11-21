# Stage 3 — Weigh sessions

## Intended behavior

`lat.md/livestock-systems.md#Herd-work days` says `runWeighSession` updates average
weight from a seeded reading, defaulting an unweighed herd to the species baseline in
`DEFAULT_CULL_WEIGHT_KG` so a weigh cannot invent a 500 kg sheep and inflate cull
revenue. `lat.md/nutrient-herd-detail.md#Body condition and hazards` supplies
`bodyConditionScore`, and `lat.md/livestock.md#Herds` ties herd weight to care/state.
`lat.md/simulation.md#Determinism` requires the draw to be seed-addressed.

## What works now

- The fix is present and verified. `runWeighSession` finds an incomplete `weigh`
  session, draws `uniform(seed, 'livestock.condition', day, 'weigh:<sessionId>', 0)` and
  writes `avgWeightKg = round((herd.avgWeightKg ??
  DEFAULT_CULL_WEIGHT_KG[speciesId] ?? 80) * (0.97 + noise * 0.06))`
  (`src/farmbench/engine/herd-work.ts:161-202`). The 0.97..1.03 multiplier is bounded and
  centred, so a weigh cannot manufacture performance. Species baselines are in
  `src/farmbench/engine/livestock-breeding.ts:104-112` (sheep 80 kg, layer 2 kg, etc.).
- Probe: opening `H-001` (layer) had `avgWeightKg: undefined`; after one weigh it was
  2 kg. Re-running the same session returned `ALREADY_CONTAINED`, so a session is
  single-use (`:172`).
- The weighed value is a real economic input: `defaultCullPriceCentsPerHead`
  (`src/farmbench/engine/livestock-breeding.ts:136-154`) is consumed by the cull/sale
  handlers at `src/farmbench/tools/livestock/registry-livestock.ts:1202` and
  `src/farmbench/tools/registry/animal-care.ts:688`, and weight-graded processing uses
  `avgWeightKg` at `src/farmbench/tools/registry/markets.ts:1474-1483`. Weight also feeds
  the Night condition score (`src/farmbench/engine/livestock-tick.ts:692-698`).

## What is broken or missing now

- **HW-14 (Low).** A weigh does not seed or refresh the BCS history. `bcsTrend`
  (`src/farmbench/engine/livestock-depth.ts:35-68`) only reports over
  `herd.conditionScoreHistory`, which is created solely by the separate `track_condition`
  tool (`src/farmbench/tools/registry/animal-care.ts:527-577`) and appended at Night
  (`src/farmbench/engine/livestock-tick.ts:947-954`). Probe: after a weigh, BCS history
  length was still 0 until `track_condition` was called. The agent must discover a
  second tool outside the muster seam to see the trend the prompt asks for.
- **HW-7 (residual).** Because `Observation.herds` includes `avgWeightKg` only when it is
  already defined (`src/farmbench/engine/observe.ts:699-701`), the agent sees the new
  weight only after the weigh; before it, there is no baseline hint. `get_herd_status`
  never reports weight (`src/farmbench/tools/registry/foundation.ts:156-229`).

## Exact fixes

1. Have `runWeighSession` append the derived condition score to a bounded
   `conditionScoreHistory` when tracking is active (or seed it from the baseline when
   first weighed), using `nextBcsHistory` from
   `src/farmbench/engine/livestock-depth.ts:137-155`, so the muster itself starts the
   trend the persona relies on.
2. Publish `avgWeightKg` with a species-baseline estimate and an `estimated` flag in
   `src/farmbench/engine/observe.ts:684-724` and
   `src/farmbench/tools/registry/foundation.ts:156-229` (HW-7 fix).
