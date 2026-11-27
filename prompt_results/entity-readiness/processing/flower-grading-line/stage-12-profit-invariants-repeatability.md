# Stage 12 — Profit, invariants and repeatability (`flower_grading_line`)

Verdict: **not verifiable** (source-only). Evidence class: **source-verified** for adjacent mechanics.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Cost stack | Bouquet capital 1,800,000¢; labour 25¢/min; energy 60¢/kg; yield 0.92; 10-day shelf life | `engine/value-added-processing.ts:146–158, 665–672` |
| Revenue | Register 4,200¢/kg, capped by booked value and grade-adjusted quote | `value-added-processing.ts:195–203`; `market-sale-paths.ts:205–290` |
| Grade decay | `advanceFlowerQuality` live at harvest and night | `crop-quality.ts:761, 1040` |
| NAV | Line structure and finished lots counted once | `engine/scoring.ts#computeNav` |
| Invariants | Line/batch caps and flower-quality shape checked | `invariants-extra.ts:131/867`; `invariants-sensing-marketing-water.ts:629` |
| Repeatability | Lines/batches/lots are persisted state; second season source-only continuity | source-verified |
| Named-line profit | **no such line**, no bunch revenue, no grade-dependent bouquet price | FGR-01/FGR-03 |

## Complete trace / arithmetic (source-derived, not executed)

- A conforming 100 kg bouquet batch: labour = 100 × 40 × 25 / 60 = 1,666¢; energy = 100 × 60 = 6,000¢; total 7,666¢; output ≈ 92 kg valued at `consumedValue + 7,666¢`; register quote 4,200¢/kg is a ceiling, not an automatic gain.
- Because finished-good sale omits `grade`, a `florist_a` and a `cull` bouquet of equal book value settle identically (FGR-03); the advertised florist ladder therefore does not reach line revenue.
- Lines and lots persist across ticks; ids are unique. A second-season replay was **not** executed.
- **Technical support**: not functional for the named entity; adjacent bouquet/flower-quality mechanics are partially functional.
- **Economics**: not verifiable — no authorized fixed-seed probe and no line-specific profitability evidence.
