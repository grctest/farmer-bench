# Stage 06 - Yield factor mechanics

Verdict: **Fully functional** in source. Every documented term is present, reads persisted block state, and reaches settlement through `harvestBlock` and the agronomy call site.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Block view exposes the resulting factor as `perennialQualityFactor` (`observability.ts:580-586`); harvest returns `qualityFactor` and the training factor (`perennial-blocks.ts:1101-1112`). |
| Reachable | pass | Pure function over an existing block; neutral 1 without a block (`:1475-1478`). |
| Executed | pass | `perennialBlockFactor` (`:1470-1519`) is called by `harvestBlock` (`:1010`) and by `agronomy.ts:1796`; the observation wrapper `perennialQualityFactorForField` calls it at `:1612-1619`. |
| Effective | pass | Every term changes the factor: base (`:1479-1480`), unpruned (`:1481-1487`), overload (`:1488-1491`), frost injury (`:1492-1497`), stand disease (`:1498-1500`), biennial (`:1501-1509`), noise (`:1510-1517`), clamp/round (`:1518`). |
| Observable | pass | Factor is returned in harvest data and in field status; biennial inputs are visible through `get_perennial_status`'s `yieldHistory` spread (`registry/perennial-blocks.ts:579-581`). |
| Settled | pass | The factor drives the minted lot's quantity and grade (`:1014-1033`); the recorded score is stored on the block (`recordBlockYield`, `:649-689`). |
| Repeatable | pass | Deterministic noise from `(seed, day, phase)` (`:1510-1517`); history bounded to four (`:262`, `:685`, `:912-931`). |

## Term-by-term trace

| Term | Source | Evidence |
|---|---|---|
| base `0.25 + age/(bearingAgeYears * 1.5)` | `perennial-blocks.ts:1479-1480` | source-verified |
| unpruned `x0.85` on care-season mismatch | `:1481-1487` | source-verified |
| overload `x(1 - min(0.25, (load - target) * 0.005))` only when `load > target` | `:1488-1491` | source-verified |
| frost injury `x(1 - min(0.5, injuryPct/100))` | `:1492-1497` | source-verified |
| stand disease via `perennialBlockHealthFactor(blockStandHealth01(block))` (exactly 1 at health 1) | `:1498-1500`; `crop-quality.ts:2538-2544` | source-verified |
| biennial `x(1 - 0.18)` only when last real score > mean over non-advisory, non-skipped history and at least two entries | `:1501-1509` | source-verified |
| noise `x(0.97 + noise * 0.03)` | `:1510-1517` | source-verified |
| clamp `[0.6, 1.2]`, round to 1e-3 | `:1518` | source-verified |
| history bounded to `MAX_BLOCK_YIELD_HISTORY = 4` | `:262`, `:685`, `:912-931` | source-verified |

## Consumers and persistence

- `harvestBlock` uses the factor for quantity (`:1014-1022`) and grade (`:1023-1030`), then records it through `recordBlockYield` (`:1034`).
- `agronomy.ts` multiplies the same factor into physical crop quality at `:1796`; the Night frost stamp is carried into the tick at `:2036-2042`.
- Persisted inputs: `cropLoadPct`, `yieldHistory`, `lastPruneSeasonStartYear`, `frostInjuryPct`, `diseasePressurePct` (module augmentation `perennial-blocks.ts:35-92`).
- `recordBlockYield` rejects non-finite/negative scores (`:660`), clamps stored score to `<= 1` (`:682`), deduplicates by year and kind (`:664-671`) and keeps the last four (`:685`).

## Findings

None specific to this stage. The double use of quality for quantity and grade is recorded as L-07.

## Not verified

- Numerical factor values on a live seed: runtime **not re-probed**. All term arithmetic above is source-derived.
