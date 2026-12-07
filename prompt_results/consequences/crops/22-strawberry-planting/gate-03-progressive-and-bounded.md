# Gate 3 — Progressive and bounded (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `harvest_perennial_block` (`registry/perennial-blocks.ts:343-372`) | source-verified | Pass |
| Engine function | `perennialBlockFactor` (`perennial-blocks.ts:1275-1318`) | source-verified | Pass |
| Age term | `0.25 + age/(1×1.5)` (`1284-1285`) | source-verified | Pass |
| Missed prune | `×0.85` (`1286`) | source-verified | Pass |
| Overload | `if load > 75: ×(1 - min(0.25, (load-75)×0.005))` (`1287-1290`) | source-verified | Pass |
| Frost injury | `× (1 - min(0.5, injury/100))` (`1293-1296`) | source-verified | Pass |
| Disease | `× (0.85 + health×0.15)` (`1297-1299`) | source-verified | Pass |
| Biennial | `× (1 - 0.05)` when last > mean (`1300-1308`) | source-verified | Pass |
| Bounds | clamp `0.6–1.2` (`1317`) | source-verified | Pass |

## Arithmetic (strawberry, bearingAge 1)
| Age | Base | Unpruned | Load 100 |
|---|---|---|---|
| 1 | 0.917 | 0.779 | 0.802 |
| 2 | 1.583 → clamp 1.2 | 1.346 → 1.2 | 1.385 → 1.2 |

Load 100: `(100-75)×0.005 = 0.125` → `×0.875`. Biennial after a high year: `×0.95`.
The age term exceeds the clamp from age 2, so a mature strawberry block is capped at `1.2`; the
clamp bounds the upside while penalties still apply before it.

## Gate verdict
**Pass.** Explicit monotone terms with a documented clamp; no arbitrary reset.
