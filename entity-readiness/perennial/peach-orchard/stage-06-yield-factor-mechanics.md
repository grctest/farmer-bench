# Stage 6 — Yield factor mechanics (`peach`)

**Verdict: Partially functional.** All terms implemented and used by harvest; agronomy consumer unreachable for pure block.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Base `0.25 + age/(3×1.5)` | S | `perennial-blocks.ts:646–647` | pass |
| Unpruned ×0.85; overload `×(1 − min(0.25,(load−60)×0.005))` | S | `perennial-blocks.ts:648–652` | pass |
| Biennial ×(1−0.12) on non-advisory history where last > mean | S | `perennial-blocks.ts:653–659` | pass |
| Noise ×(0.97 + noise×0.03) on `agronomy.yield_noise` | S | `perennial-blocks.ts:660–667`; `core/rng.ts#RNG_STREAMS:13` | pass |
| Clamp [0.6,1.2], round 1e-3 | S | `perennial-blocks.ts:668` | pass |
| Persists via history; agronomy call exists | S | `perennial-blocks.ts:423–430`, `:156`; `agronomy.ts:1165` | pass |
| Live for pure block field in agronomy | S | `field-work.ts:116` prevents co-planting | fail P-06 |

## Trace

`harvest_perennial_block` passes seed (`registry/perennial-blocks.ts:173`) → `harvestBlock:454` → `perennialBlockFactor` filters advisory history (`:653`) → `recordBlockYield` appends bounded rounded score → factor drives quantity and grade (`:458–477`) → lot value enters inventory NAV; cash only if sale worked (stage 8) → `invariants-extra.ts:391–395`. Base at bearing age 3 ≈ 0.917; maximum gross `15,000 × 50 × 1.38 = 1,035,000¢/ac` below 1,500,000¢/ac establishment.
