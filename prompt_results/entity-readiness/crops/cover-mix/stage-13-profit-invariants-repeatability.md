# Stage 13 — Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day cover-mix year be reconciled (seed, operations, service credit, N/quality/weed carry), repeated for a second season, and do guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | **Not verifiable** | source-only |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Seed expense is the provisional 10% of gross on the planting path | `src/farmbench/tools/registry-work-order-planting.ts` (~2035) → `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents` | source-verified | **defect (CM-08, Medium)** |
| With null yield and null price that fallback is exactly 0¢ | arithmetic: `0 × 0 × acres × factor × 0.1 = 0` | source-verified (arithmetic) | **defect (CM-08)** |
| Seed inventory, when bought, is consumed and priced | `resolveSeedInventory` / `postPlantingSeedExpense` (`registry-work-order-planting.ts`) | source-verified | confirmed |
| Service credit is booked once per field-year | `applyCoverTermination` guard | source-verified | confirmed |
| Service credit reaches scoring | `scoring.ts#soilServiceCreditCents` | source-verified | confirmed |
| Rotation +2% / weed −0.05 carried to following crop | `crop-quality.ts#refinedRotationQualityFactor`, `#rotationWeedPressure` | source-verified | confirmed (flat) |
| Second-season durability of the rotation interval 0 | `ROTATION_INTERVAL_YEARS.cover_mix = 0` | source-verified | confirmed |
| Guard path: attempted sale of a cover lot | refused in `harvestToInventory`; hay bypass exists | source-verified | partial |
| Guard path: failed establishment | stand 'failed' → biomass 0 | source-verified | confirmed |
| Guard path: late termination | no cover-specific penalty | source-verified | partial |
| Invariants hold after termination | `assertStateInvariants`; nutrient flux invariant through `applyNutrients` | source-verified (not run) | not re-probed |

## Reconciliation sketch (source-derived, per acre, 1 year)

- Revenue: 5,000¢ service credit + N credit 38 lb/ac × 1.12085 kg/ha (at full biomass) valued only through the next crop's fertility, + flat rotation +2%/−0.05.
- Cost: seed 93 lb/ac at 95¢/lb if the agent buys `seed-cover_mix` (8,835¢/ac) or 0¢ through the null-yield fallback; termination work-order fuel/wear/labour.
- Because the fallback seed cost is 0 and the service credit is full at any biomass, the profitable strategy in source is buy-nothing → plant → terminate immediately → +5,000¢/ac, which is not the intended economic loop.

## Gaps

- CM-03 and CM-08 make the credit/seed economics exploitable.
- Economic viability of the intended loop (full stand, 365 days) is **not established**; no fixed-seed run was performed in this source-only audit.
- No runtime probe.
