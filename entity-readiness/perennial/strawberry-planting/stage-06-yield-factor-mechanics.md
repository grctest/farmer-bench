# Stage 6 — Yield factor mechanics (`strawberry`)

**Verdict: Partially functional.** All terms implemented and used by harvest; agronomy consumer unreachable for pure block.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Base `0.25 + age/(1×1.5)` → ≈0.917 at age 1 | S | `perennial-blocks.ts:646–647` | pass |
| Unpruned ×0.85 → ≈0.779 (US No. 2 band) | S | `perennial-blocks.ts:648`, `:467–474` | pass |
| Overload `×(1 − min(0.25,(load−75)×0.005))` | S | `perennial-blocks.ts:649–652` | pass |
| Biennial ×(1−0.05) on non-advisory history where last > mean | S | `perennial-blocks.ts:653–659` | pass |
| Noise ×(0.97 + noise×0.03) on `agronomy.yield_noise` | S | `perennial-blocks.ts:660–667`; `core/rng.ts#RNG_STREAMS:13` | pass |
| Clamp [0.6,1.2], round 1e-3 | S | `perennial-blocks.ts:668` | pass |
| Persists via history; agronomy call exists | S | `perennial-blocks.ts:423–430`, `:156`; `agronomy.ts:1165` | pass |
| Live for pure block field in agronomy | S | `field-work.ts:116` prevents co-planting | fail P-06 |

## Trace

`harvest_perennial_block` passes seed (`registry/perennial-blocks.ts:173`) → `harvestBlock:454` → `perennialBlockFactor` filters advisory history (`:653`) → `recordBlockYield` appends bounded rounded score → factor drives quantity and grade (`:458–477`) → lot value enters inventory NAV; cash only if sale worked (stage 8) → `invariants-extra.ts:391–395`. At bearing the base ≈0.917 (pruned → US No. 1, unpruned → US No. 2). Gross realizable at maximum factors: `14,000 × 110 × 1.38 = 2,125,200¢/ac`, above the 600,000¢/ac establishment cost — but this uses the provisional, unsourced price (P-13) and cannot be realized through the broken sale path (P-01).
