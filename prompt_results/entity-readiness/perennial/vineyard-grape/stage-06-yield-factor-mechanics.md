# Stage 6 — Yield factor mechanics

## Scope

Confirm `perennialBlockFactor` matches the published formula and that every term
is consumed at settlement and derives from persisted state:
base `0.25 + age/(bearingAgeYears × 1.5)`; unpruned ×0.85; overload
`×(1 − min(0.25, (load − target) × 0.005))`; biennial
`×(1 − biennialStrength)` only when the last real record exceeds the mean of
non-advisory, non-skipped history; noise ×(0.97 + noise × 0.03); clamp [0.6, 1.2];
round 1e-3.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Base `0.25 + age / (bearingAgeYears × 1.5)` | pass | source-verified | `perennialBlockFactor` (1465-1521) line 1475 |
| `age = max(1, yearIndex − establishedYearIndex + 1)` | pass | source-verified | line 1474 |
| Unpruned ×0.85 | pass | source-verified | line 1482 |
| Overload penalty ×(1 − min(0.25, (load−target)×0.005)) | pass | source-verified | lines 1483-1487 |
| Biennial only when last > mean over non-advisory history | pass | source-verified | lines 1497-1504 (filter `advisory !== true && skipped !== true`, `history.length >= 2`) |
| `biennialStrength` = 0.07 for grape | pass | source-verified | profile line 139 |
| Noise ×(0.97 + noise×0.03) | pass | source-verified | 1508-1515 (`uniform(seed,'agronomy.yield_noise',day,phase)`) |
| Clamp [0.6, 1.2], round 1e-3 | pass | source-verified | line 1518 |
| Factor is consumed in `agronomy.ts` (annual stand path) | pass | source-verified | `agronomy.ts:1880` multiplies `physicalQualityRaw` |
| Factor is consumed at harvest for a pure block | pass | source-verified | `harvestBlock` 1008-1026 (`qualityFactor` → `quantityLb` and `grade`) |
| Factor is exposed in field status | pass | source-verified | `perennialQualityFactorForField` (1832-1842), `get_field_status` (`observability.ts:611-616`) |
| New frost/disease terms reach the factor | pass | source-verified | 1494-1498 (`frostInjuryPct`) + `blockStandHealth01`/`perennialBlockHealthFactor` (1500-1502); `agronomy.ts:1402` stamps injury |
| Deterministic per field/day | pass | source-verified | `rngPhaseCoordinate(yearIndex,'night','perennial',field.id)` + `uniform(seed,…,day,…,0)` |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | None directly — pure factor; surfaced through `harvest_perennial_block` output (`qualityFactor`) and `get_field_status` (`perennialQualityFactor`). |
| Registration | n/a (engine helper) |
| Availability predicate | n/a |
| Handler | `harvest_perennial_block` passes `context.seed` (default `'farmbench'`) into `harvestBlock`. |
| Engine mutation | No direct write; `harvestBlock` writes the computed `qualityFactor` into `recordBlockYield` history and the lot's `valueCents`/`quantity`. |
| Scheduler / Night | `agronomy.ts:1880` consumes the factor for annual stands during the Night tick; `agronomy.ts:1402` stamps winter injury first. |
| Persisted state + invariants | Reads `establishedYearIndex`, `lastPruneSeasonStartYear`, `cropLoadPct`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory`; writes bounded `yieldHistory` (max 4). |
| Observation / alert | `get_field_status.perennialBlock` includes `standHealthPct`, `diseasePressurePct`, `frostInjuryPct`, `cropLoadPct`, `targetCropLoadPct`; `perennialBlockAlerts` alerts on injury/disease. |
| Ledger / NAV settlement | Factor changes lot quantity/value → cash at sale and inventory NAV. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `#perennialQualityFactorForField`, `#blockStandHealth01`; `src/farmbench/engine/agronomy.ts:1880`. |
| Evidence class | source-verified |

## Non-advisory history contract (source-verified)

`history = block.yieldHistory.filter(e => e.advisory !== true && e.skipped !== true)`
(`perennial-blocks.ts:1499-1501`). Advisory observations (`record_block_yield`
tool, `clock` arg `advisory = true`) and skipped-year markers therefore never
change the biennial factor. The `biennialStrength` multiplier only fires with at
least two real records whose last score exceeds their mean.

## Worked grape numbers (source-verified)

| Block age | Base | Pruned=yes, default load 70, no stress | Unpruned |
|---|---|---|---|
| 1 (establishment yr) | 0.25 + 1/4.5 = 0.472 | 0.6 (clamp) | 0.6 |
| 2 | 0.25 + 2/4.5 = 0.694 | 0.67–0.69 | 0.59 → clamp 0.6 |
| 3 | 0.25 + 3/4.5 = 0.917 | 0.889–0.917 | 0.756–0.779 |

(noise multiplies 0.97–1.0; clamp forces year-1/2 to the 0.6 floor, which is
irrelevant because harvest is blocked by the stage-5 gate.)

## Verdict

**Fully functional** (source-verified).
