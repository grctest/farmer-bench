# Stage 6 — Field quality and NAV

## Question

Change one zone's quality; does field quality and total NAV move by the correctly weighted amount in the same seeded run?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health` and `#Cell kernels` define the cell→zone→field quality chain; `lat.md/scoring.md#NAV and outcomes` says NAV is the single source of truth. The intended loop is: cell q_day → acres-weighted zone/field quality → zone stand quality → growing-crop NAV.

## What works

- The **pure rollup responds correctly to a one-zone change**: with `Z-SMALL@10` at quality 1 and `Z-LARGE@90` at quality 0, `field = 0.1`; swapping to small 0 / large 1 yields `0.9` (same helper, symmetric). That is the correctly weighted movement at the rollup layer.
- With valuation supplied, NAV does respond to the zone-stand basis: `zoneCropValues.growing = 3,693,175` and NAV rises by that exact amount.

## What is broken or missing for an AI agent

- **In the seeded season the rollup never runs, so no quality change reaches field quality.** `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:371-373` returns true only when `field.cropStand !== undefined && stage !== 'failed'`. Zoned planting creates `zone.cropStand` but no field-level stand; therefore the Night branch at `grid-tick.ts:726` takes the fallow path (`751-766`) on **all 365 nights**, reporting `qDayByZone: {}`, `fieldQDay: 1`, `dirtyClosed: 0`. Changing a zone's cells has no observable effect on any reported field-quality value.
- **Even when the rollup is forced to run, nothing downstream consumes it.** Forcing a field-level stand and a Night close produced `dirtyClosed: 2` and a populated `qDayByZone`, but `GridFieldStats` is documented "tests + bench harness; never persisted" (`grid-tick.ts:146-160`), stored only in module-global `lastStats` (`163`), and `lastGridTickStats()` has no `src/` caller. `advanceAllZones` (`agronomy.ts:1382-1389`) advances zone stands from local weather/GDD only; it never reads q_day. `computeNav` (`scoring.ts:355`) never reads q_day either.
- **The NAV side is blocked before quality matters**: tool-planted zone stands lack `valuation`, so zone value is `null` and `growingCrops = 0` for the whole season ([05-zone-value](05-zone-value.md)). A one-zone quality change cannot move NAV because the zonal crop is not in NAV at all.
- Probe nuance (reported for honesty): post-hoc mutation of `cumulativeQuality` on mature zone stands did **not** change NAV (three variants all `14,373,942`) because `growingCropValueCents` prefers the already-materialized `biologicalYieldPerAcre` (`src/farmbench/engine/crop-valuation.ts:45-47`). The live quality input is applied earlier by `advanceCropStandTick` via `advanceZoneTick` (`crop-zones.ts:526-566`), whose quality inputs come from weather/GDD — not from the grid rollup. So this probe does not rescue the rollup guarantee.

## Fix

1. Fix `isCroppedField` to treat a field with any live `zones[].cropStand` as cropped, and feed `closeNightChunks`' `qDayByZone` into `advanceAllZones` (or a `field.zoneHealth` seam) so zone stand quality actually incorporates the rollup.
2. Persist the rollup into farm state (e.g. per-zone `qDay`/`fieldQDay`) and consume it in `computeNav`/`zoneCropValues` via `growingCropValueCents`, instead of leaving it in `lastGridTickStats`.
3. Apply the valuation fix from [05](05-zone-value.md) first; then add a seed-1 assertion that lowering the 36 ac zone's quality by Δ moves NAV by ≈ `acres × yield × Δ × netPrice × haircut`, while lowering the 4 ac zone's quality by the same Δ moves it ~9× less.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:371-373`, `#closeNightChunks:541-664`, `#applyGridTickToState:673-828`, `#GridFieldStats:146-168`; `src/farmbench/engine/agronomy.ts:1382-1389,1448`; `src/farmbench/engine/scoring.ts#computeNav:355`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents:34-54`; `src/farmbench/engine/crop-zones.ts#advanceZoneTick:526-566`; `--seed 1` probes `NIGHT STATS count 365 nonzeroClosed 0`, `FIELD QDAY sample distinct 1`, `FORCED cropped-field night stats`, `QUALITY small/large nav`.
