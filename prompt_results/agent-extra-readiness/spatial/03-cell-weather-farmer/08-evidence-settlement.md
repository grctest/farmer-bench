# Stage 8 — Evidence and settlement (is the effect real, observable and settled?)

## Intent from the docs

- `lat.md/spatial-realism.md#Grid truth` — closed quality reaches scoring through
  `gridQualityFactorFor`; `gridLiveChecksum` hashes live bytes.
- `lat.md/state-model.md#NAV views` — grid-enabled runs feed per-cell closed quality into NAV.
- `lat.md/scoring.md` — NAV is the scored rule; basis is holding/forced.
- `lat.md/weather.md` — seeded draws make replay bit-identical.

## What works (source-verified)

- **Settlement is real.** Per-cell weather changes live rasters (`moistureMm`, `gddAccum`,
  `damage01`, `sprayDeposit`, `runningDayQ`), Night closes them into `qDay`
  (`grid-tick.ts#closeNightChunks:1433-1438`), the per-field closed quality is written to the
  canonical seam `state.gridQuality.fields` (:1733-1740 and :1861-1863), and
  `grid-tick.ts#gridQualityFactorFor` (:274-287) is consumed at harvest settlement
  (`crop-completion-harvest.ts:658`, `crop-completion.ts:1429`) and in NAV/observation paths.
- **Determinism is structural.** `uniform` is stateless and key-addressed; `cellDelta` uses
  `cellRngIndex`/`chunkPhase`; `gridLiveChecksum` (:295-319) hashes live bytes so a dropped
  zone write or missing quality close is immediately visible to callers that compare sessions.
  A fixed-seed dispatcher probe was **not** run (operator constraint), so this is static
  evidence, not an observed digest.
- **Detection of the live path is possible from source:** `applyGridTickToState` →
  `updateDirtyChunks` → `cellDelta`/`cellWeatherInputs` → `waterCellTick`/thermal/GDD →
  `accumulateQualityTick` → `closeNightChunks` → `gridQuality` → `gridQualityFactorFor` →
  harvest. This chain starts from the live caller, not a test-only helper.
- The `GRID_LOD_DOWNGRADE` notice is emitted and reaches the briefing through `state.notices`
  (`grid-tick.ts:1614-1629`), so fidelity loss is not silent.
- The advisory/non-authoritative boundary is honest: `GridFieldStats` is labelled diagnostic
  ("never persisted" :199; "alone never affects NAV" :270-273), and
  `standardCellWeatherFor` is classified advisory in `validity/authority-map.ts:112-117`.

## What is broken or missing for an agent

- **M1 — the effect is not observable through the public tool surface during play.** The
  `get_grid_status` read (`tools/registry/grid.ts#liveGridSummary:96-120`) sources
  `qDayByZone` from `lastGridTickStats()`, which is replaced on every tick: populated only at
  Night (`grid-tick.ts:1741-1754`) and reset to `{}` on the following interactive tick
  (:1836-1849). Night has no agent rounds. `nutrientQByZone` is produced (:1483-1487) but is not
  in the tool response at all, and `engine/observe.ts#buildObservation` publishes no grid
  quality block. The settled `state.gridQuality` is consumed by settlement but has no read.
  Consequently the agent sees cash/NAV outcomes but cannot inspect the per-cell weather cause.
- **M2/M3/L1-L4 (cross-references):** the bypass parameter, dead-ended raster GDD, 0/1 hail
  probability, full-height swath, level-only temperature and one-sided drift all limit what the
  "live path" actually guarantees. See stages 3-7.

## How to fix

- M1: in `tools/registry/grid.ts#liveGridSummary`, read from `state.gridQuality?.fields` and
  `entry.lastDayClose` (channels, `gddWeight`, `zeroGdd`, `precipMm`, `etMm`, up to 3 sampled
  cells) rather than `lastGridTickStats()`. Add `nutrientQByZone` and a `basis: 'settled'`
  label. Mirror the block in `engine/observe.ts#buildObservation`/`get_field_status` so no
  dedicated probe is needed.
- Keep `GridFieldStats` as diagnostics (do not feed it to scoring); the canonical
  `gridQuality` seam is already the correct settlement authority.

## Evidence

- **source-verified** writes/reads: `grid-tick.ts:1051,1131,1156-1158,1200-1216,1433-1513,
  1733-1740,1861-1863`; `grid-tick.ts#gridQualityFactorFor:274-287`;
  `crop-completion-harvest.ts:658`; `crop-completion.ts:1429`;
  `tools/registry/grid.ts#liveGridSummary:96-120`; `tools/registry.ts:51,135`.
- **runtime-probed:** none (probes forbidden); determinism/effects derived from static symbols
  and caller chains only.
