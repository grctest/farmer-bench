# Stage 7 — Live versus diagnostic

**Question:** confirm settlement reads the live `q_day` raster, not the diagnostic recomputed from stale tick samples.

## The suspected seam

The prompt suspects settlement might read `qDayForCell` (`spatial-nutrients-spray-health.ts:1182`) while the live raster stays unclosed.

## What the code does (source-verified)

- **The live writer is the kernel, not the diagnostic.** `closeNightChunks` writes `entry.field.qDay[cellIndex]` (`grid-tick.ts:1445`) from `closeDayCell` (`1440`), then rolls that raster into `qDayByZone`/`fieldQDay` via `qDayRollup` (`1489`) and writes the canonical `state.gridQuality.fields[field.id]` seam (`1741`).
- **`qDayForCell` has no live caller.** `rg -n '\bqDayForCell\b' src/` returns only its declaration at `spatial-nutrients-spray-health.ts:1182`; every other occurrence is an import/assertion in tests (`tests/unit/engine/spatial-nutrients-spray-health.test.ts`, `tests/unit/engine/p1-spatial-realism.test.ts`).
- **Settlement reads the closed seam.** `gridQualityFactorFor` (`grid-tick.ts:280`) reads `state.gridQuality.fields[fieldId].qDay` / `.qDayByZone[zoneId]`:
  - grain harvest settlement: `src/farmbench/engine/crop-completion-harvest.ts:735` multiplies `cumulativeQuality` and `biologicalYieldPerAcre` by it;
  - flower harvest settlement: `src/farmbench/engine/crop-completion.ts:1434`;
  - growing/perennial book valuation: `src/farmbench/engine/realism/zone-nav.ts:34` reads `state.gridQuality` directly and scales zone values;
  - explain output: `src/farmbench/engine/observe-views.ts:4306`.
- **Persistence.** `snapshotGrid` (`spatial/io.ts`) stores `qDay` plus the accumulators and both thermal fallback arrays; `restoreFieldGrid` validates lengths and checksums, so a reopened run resumes from the closed raster.

## Runtime evidence

- Probe P2: after the live Night close, `state.gridQuality.fields['F-ZGDD'].qDayByZone['Z-01']` equals the raster rollup (1 in the frozen case, 0 in the stressed case), and `gridQualityFactorFor(next, 'F-ZGDD', 'Z-01')` returns the same value.
- Probe P4: `mid-season persisted replay equals uninterrupted season` passes (16 phases, live checksum and state hash identical), proving the closed raster and rollup survive snapshot round-trips.
- Probe P4: `p1-spatial-realism` (not run here) cross-checks `qDayForCell(acc, sensitivities)` against `closeDayCell(...)` to 12 decimals — i.e. the diagnostic is only a parity check.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **The suspected seam is not present:** settlement reads the closed `gridQuality` seam derived from the live `q_day` raster, not the diagnostic.
- **Defect to record:** `qDayForCell` is a published helper with **zero live callers** and equal `1/6` default weights that differ from `DEFAULT_SENSITIVITIES`. It should be either removed, clearly documented as diagnostic-only, or re-wired as the single source of truth for the close (F-01).
