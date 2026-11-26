# Stage 6 — Yield factor mechanics (`grape`)

**Verdict: Partially functional.** All factor terms are implemented and consumed by harvest; the agronomy consumer is unreachable for a pure block field.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Base `0.25 + age/(3×1.5)` | S | `perennial-blocks.ts:646–647` | pass |
| Unpruned ×0.85; overload `×(1 − min(0.25,(load−70)×0.005))` | S | `perennial-blocks.ts:648–652` | pass |
| Biennial ×(1−0.07) when last > mean of **non-advisory** history | S | `perennial-blocks.ts:653–659` | pass |
| Noise ×(0.97 + noise×0.03) from `agronomy.yield_noise` | S | `perennial-blocks.ts:660–667`; `core/rng.ts#RNG_STREAMS:13` | pass |
| Clamp [0.6,1.2], round 1e-3 | S | `perennial-blocks.ts:668` | pass |
| Factor reaches `agronomy.ts` and persists via inputs/history | S | `agronomy.ts:1165`; `perennial-blocks.ts:423–430`, `:156` | pass |
| Live for a pure block field in agronomy | S | `field-work.ts:116` blocks co-planting | fail P-06 |

## Trace

`harvest_perennial_block` passes the run seed (`registry/perennial-blocks.ts:173`) → `harvestBlock:454` calls `perennialBlockFactor` → history filtered by `advisory !== true` (`:653`) → `recordBlockYield` appends a rounded, bounded score (`:411–431`) → quality factor drives `quantityLb` and grade (`:458–477`) → lot value reaches inventory NAV, and cash only if the sale worked (stage 8 P-01) → `invariants-extra.ts:391–395` bounds history. At bearing age 3 the base is `0.25 + 3/4.5 ≈ 0.917`; maximum gross per acre is `8,000 × 80 × 1.38 = 883,200¢`, below the 2,200,000¢/ac establishment cost.
