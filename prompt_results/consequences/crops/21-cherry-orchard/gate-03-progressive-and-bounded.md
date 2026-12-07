# Gate 3 — Progressive and bounded (cherry orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `harvest_perennial_block` (`registry/perennial-blocks.ts:343-372`) | source-verified | Pass |
| Engine function | `perennialBlockFactor` (`perennial-blocks.ts:1275-1318`) | source-verified | Pass |
| Age term | `0.25 + age/(5×1.5)` (`1284-1285`) | source-verified | Pass |
| Missed prune | `×0.85` (`1286`) | source-verified | Pass |
| Overload | `if load > 68: ×(1 - min(0.25, (load-68)×0.005))` (`1287-1290`) | source-verified | Pass |
| Frost injury | `× (1 - min(0.5, injury/100))` (`1293-1296`) | source-verified | Pass |
| Disease | `× (0.85 + health×0.15)` (`1297-1299`) | source-verified | Pass |
| Biennial | `× (1 - 0.10)` when last > mean (`1300-1308`) | source-verified | Pass |
| Bounds | clamp `0.6–1.2` (`1317`) | source-verified | Pass |

## Arithmetic (cherry, bearingAge 5)
| Age | Base | Unpruned | Load 100 |
|---|---|---|---|
| 1 | 0.383 | 0.326 | 0.274 |
| 3 | 0.650 | 0.553 | 0.464 |
| 5 | 0.917 | 0.779 | 0.655 |
| 6 | 1.050 | 0.893 | 0.750 |

Load 100: `(100-68)×0.005 = 0.16` → `×0.84`. Biennial after a high year: `×0.90`.
Combined worst case at age 5: `0.917 × 0.85 × 0.84 × 0.90 ≈ 0.589` → clamped to `0.6`.

## Gate verdict
**Pass.** Explicit monotone terms with a documented clamp; no arbitrary reset.
