# Gate 3 — Progressive and bounded (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `harvest_perennial_block` reads the factor (`registry/perennial-blocks.ts:343-372`) | source-verified | Pass |
| Engine function | `perennialBlockFactor` (`perennial-blocks.ts:1275-1318`) | source-verified | Pass |
| Age term | `0.25 + age/(3×1.5)` (`1284-1285`) | source-verified | Pass |
| Missed prune | `×0.85` (`1286`) | source-verified | Pass |
| Overload | `if load > 60: ×(1 - min(0.25, (load-60)×0.005))` (`1287-1290`) | source-verified | Pass |
| Frost injury | `× (1 - min(0.5, injury/100))` (`1293-1296`) | source-verified | Pass |
| Disease | `× (0.85 + health×0.15)` (`1297-1299`) | source-verified | Pass |
| Biennial | `× (1 - 0.12)` when last > mean of real history (`1300-1308`) | source-verified | Pass |
| Bounds | clamp `0.6–1.2` (`1317`) | source-verified | Pass |

## Arithmetic (peach, bearingAge 3)
| Age | Base | Unpruned | Load 100 |
|---|---|---|---|
| 1 | 0.472 | 0.401 | 0.377 |
| 2 | 0.694 | 0.590 | 0.555 |
| 3 | 0.917 | 0.779 | 0.733 |
| 4 | 1.139 | 0.968 | 0.911 |

Load 100: `(100-60)×0.005 = 0.20` → `×0.80`. Biennial after a high year: `×0.88`.
Combined worst case at age 3: `0.917 × 0.85 × 0.80 × 0.88 ≈ 0.549` → clamped to `0.6`.

## Gate verdict
**Pass.** Explicit, monotone terms with a documented clamp and no arbitrary reset.
