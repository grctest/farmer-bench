# Gate 3 — Progressive and bounded (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | Any harvest path (`harvest_perennial_block`) reads the factor | source-verified | Pass |
| Handler | `registry/perennial-blocks.ts:343-372` | source-verified | Pass |
| Engine function | `perennialBlockFactor` (`perennial-blocks.ts:1275-1318`) | source-verified | Pass |
| Age term | `0.25 + age/(bearingAgeYears × 1.5)` (`1284-1285`) | source-verified | Pass |
| Missed prune | `if (lastPruneYearIndex !== yearIndex) factor *= 0.85` (`1286`) | source-verified | Pass |
| Overload | `if (load > 70) factor *= 1 - min(0.25, (load-70)×0.005)` (`1287-1290`) | source-verified | Pass |
| Frost injury | `factor *= 1 - min(0.5, frostInjuryPct/100)` (`1293-1296`) | source-verified | Pass |
| Disease | `factor *= 0.85 + health×0.15` (`1297-1299`, `crop-quality.ts:2534-2540`) | source-verified | Pass |
| Biennial | `×(1 - 0.07)` only when last non-advisory/non-skipped score > mean (`1300-1308`) | source-verified | Pass |
| Bounds | `Math.max(0.6, Math.min(1.2, factor))` (`1317`) | source-verified | Pass |

## Arithmetic (grape, bearingAge 3)
| Age | Base | Unpruned | Load 100 |
|---|---|---|---|
| 1 | 0.472 | 0.401 | 0.341 (load 100: ×0.85) |
| 2 | 0.694 | 0.590 | 0.502 |
| 3 | 0.917 | 0.779 | 0.663 |
| 4 | 1.139 | 0.968 | 0.823 |

Biennial after a high year: `×0.93`. Final clamp still applies.

## Gate verdict
**Pass.** Monotone worsening under explicit terms with a documented 0.6–1.2 clamp; no arbitrary
reset. The factor is the single settlement consumer in `harvestBlock` (`perennial-blocks.ts:887`)
and the status wrapper (`1376-1383`).
