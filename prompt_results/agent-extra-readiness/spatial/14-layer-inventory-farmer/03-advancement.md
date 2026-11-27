# Stage 3 — Advancement

## Question

Do M/A/E/N ticks update all running-day quality channels and weights per cell?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) says `[[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]]` "advances the world". `lat.md/spatial-internals.md#Cell kernels` (lines 9–11) says `[[src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick]]` "collects per-channel GDD-weighted quality samples" and `closeDayCell` closes `q_day = prod Q_c^s_c` using sensitivities that sum to one. The comment at `grid-tick.ts:376-384` claims all channels accumulate and only nutrient/physical vary in V1.

## What works

- M/A/E/N tick wiring is live: `applyGridTickToState` (`grid-tick.ts:673-828`) is called at the tail of `createAgronomySystem().run` (`agronomy.ts:1271-1277`) after the scheduler and before livestock, matching the documented slot order; the 17-test wiring suite passed (including "planted zone stands accrue GDD through the agronomy tick").
- Per-cell water genuinely advances: `waterCellTick` (`kernels.ts:66-91`) is called at `grid-tick.ts:446-455` and its result is written to `layers.moistureMm`. Probe B's planted year moved moisture from the alloc value to a mean of ~80 mm with a 3.99 mm spread across cells.
- Nutrient quality is computed per cell from `nutrientCellTick` (`kernels.ts:132-175`) using the full-season demand slice `total/GRID_TICKS_PER_YEAR` (`grid-tick.ts:463-479`); the half-field burn divergence test passes (17/17 suite).
- Thermal accumulation is GDD-weighted with an unweighted fallback (`kernels.ts:239-260`, `closeDayCell:270-302`); probe B saw the `thermal` accumulator vary (1.36→3.22 across the season).

## What is broken or missing for an AI agent

- **Four of six channels are hardcoded neutral 1.0.** `updateDirtyChunks` calls `accumulateQualityTick` (`grid-tick.ts:497-505`) with `waterQuality: 1`, `thermalQuality: 1`, `pestQuality: 1`, `managementQuality: 1`; only `nutrientQuality` and `physicalQuality` (hail debit) vary. Probe B's planted-year samples at ticks 365/730/1095 showed `water=1`, `pest=1`, `physical=1`, `management=1` at every sample. The docs' "all running-day quality channels" guarantee does not hold in code.
- **Ten of twelve soil layers never advance.** The only layer write in the tick is `layers.moistureMm[cellIndex] = water.waterMm` (`grid-tick.ts:455`). N/P/K are only read (lines 463–477); `ph`, `organicMatterPct`, `compaction01`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` are never written by the tick. Probe B year-end: P=33.384624, K=179.849777, pH=6.5, OM=4.168521 identical in all 1,620 cells; compaction/emergence/gddAccum/sprayDeposit/weedSeedbank/damage all exactly 0. Nitrogen varies only because `seedSoils` noise was frozen at alloc (probe B min/max 2146.86/2156.85 = ±5 noise).
- **`q_day` is advisory-only.** `closeDayCell` output is stored in `field.qDay` (`grid-tick.ts:625`) and rolled up into `qDayByZone` / `fieldQDay` (lines 643–663) and exposed only via `lastGridTickStats()` (`grid-tick.ts:166`) — whose only callers are tests (`grid-tick-wiring.test.ts`, `realism-materialization.test.ts`). No production consumer reads `qDay`, `fieldQDay`, or `qDayByZone` to grade crops, price lots, or change NAV. A metric that cannot change a decision is not a live quality channel.
- **At coarsened cellM the advancement is destroyed between ticks.** Probe C: cellM 10 produced 12 distinct grid entries in 12 ticks, so each M/A/E tick starts from a re-seeded raster and each Night close from a fresh `lastNightClosed=null`, `thermalUnweighted=0`; `qDay[0]` became 0 (zero-unweighted-sample fallback) instead of 1 at cellM 1. This is documented as a "1 → 5 → 10 coarsening ladder" in `lat.md/spatial-internals.md#Level of detail`, so any LOD downgrade silently disables advancement.

## Fix

1. Wire real inputs into the four neutral channels: water sufficiency from the `waterCellTick` result, thermal quality from the per-cell temperature/GDD profile, pest quality from `pestPressure` on the `pests` stream, and management quality from field management state (residue/tillage/fertigation), instead of literal `1`.
2. Write the consumed nutrient pools back from `nutrientCellTick`'s `uptakeN/P/K` and advance `compaction01`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` from existing scalar/zone truth each tick, so all 12 soil layers are live.
3. Consume `qDay`/`qDayByZone` in crop quality or harvest settlement, and expose them via `get_grid_status`; add a seed-1 regression asserting ≥1 non-neutral sample for each of the six channels and ≥1 write per declared soil layer.
4. Fix the allocator identity bug (stage 2) and add a regression asserting entry reuse and `qDay` parity between cellM 1 and cellM 10 over 12 ticks.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:385-533` (writes at 455, channel inputs at 497-505), `#applyGridTickToState:673-828`, `#closeNightChunks:541-664`, `#lastGridTickStats:166`; `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:239-260`, `#closeDayCell:270-302`, `#DEFAULT_SENSITIVITIES:305-312`; `src/farmbench/engine/agronomy.ts:1271-1277`; `lat.md/spatial-internals.md#Cell kernels:7-11`; probes `probe.ts#year-10m-layers`, `probe2.ts#year-planted-samples/year-planted-layers`, `probe3.ts`.
