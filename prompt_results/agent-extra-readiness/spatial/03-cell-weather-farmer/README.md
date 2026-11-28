# Audit index — 03-cell-weather-farmer

**Prompt:** `prompts/extra-prompts/spatial/03-cell-weather-farmer.md`  
**Lens:** The live per-cell weather path (cellDelta) drives grid-tick water, thermal and hail state while cellWeatherInputs is wired.  
**Verdict:** PARTIAL — live delta path real and deterministic; drift unpriced, observability and full-season evidence missing

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — grid weather and LOD notices | Gap: no grid-weather read |
| 02-seeded-cell-delta.md | Seeded cell delta | Works |
| 03-live-tick-wiring.md | Live tick wiring | Works |
| 04-thermal-and-hail.md | Thermal and hail channels | Works |
| 05-hail-swath.md | Hail swath | Works |
| 06-unwired-helper.md | Unwired helper | Premise stale; other helpers unwired |
| 07-crop-and-spray-outcome.md | Crop and spray outcome | Partial: crop reached, spray drift not |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — full 1 m season not re-probed |

## What works

- `cellDelta` (`weather-field.ts:112-149`) is called inline in `updateDirtyChunks` (`grid-tick.ts:565`) with deterministic seeded values; a same-seed/same-day double call matched exactly (runtime-probed).
- `cellWeatherInputs` (`weather-field.ts:156-171`) — contrary to the prompt premise — IS live: called at `grid-tick.ts:575-580` inside `updateDirtyChunks` (source-verified).
- The temp delta feeds GDD/thermal quality (`grid-tick.ts:616-641`) and the hail swath debits physical quality (`:638`); both flow into `qDay` via `closeDayCell` (source-verified).
- `hailSwathForDay` produces a seeded contiguous band; a day-80 probe returned centreU≈0.324, halfWidthU≈0.110, peak≈0.945 (runtime-probed).
- Closed quality reaches scoring via `gridQualityFactorFor` (`grid-tick.ts`) (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | High | driftExposure01 computed but never priced |
| F2 | Medium | No tool exposes per-cell weather or qDay outcomes |
| F3 | Medium | 1 m realism season not re-probed to completion |
| F4 | Low | sprayDepositCell and standardCellWeatherFor have no production callers |

## Now-fixed / resolved

- **Prompt premise "cellWeatherInputs is intentionally unwired" is stale** — Current `grid-tick.ts:575-580` calls `cellWeatherInputs` inside `updateDirtyChunks`; `weather-field.ts:11-13` identifies it as the live realism helper. The premise is corrected; add a regression test guarding the call. (source-verified)
- **Live cellDelta → moisture/thermal/hail → qDay chain verified** — `cellDelta` deterministic (runtime-probed) and its precip/temp/hail values are written into moisture and running-day channels at `grid-tick.ts:581-662` (source-verified). (runtime-probed, source-verified)

The prompt premise about an unwired cellWeatherInputs is stale. The real gaps are unpriced driftExposure01, no tool view of grid weather, and no full 1 m season re-probe.

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
