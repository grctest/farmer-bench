# Stage 8: Profit, invariants and repeatability

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase prepaid/cash ([[../../../src/farmbench/engine/input-market.ts]]:920-932); delivery prepaid→inventory (input-market.ts:1076-1092); application fertilizer/inventory ([[../../../src/farmbench/engine/crop-operations.ts]]:710-729). | source-verified |
| Invariants | State invariants every tick ([[../../../src/farmbench/engine/state/invariants.ts]]:3); lime status enum validated ([[../../../src/farmbench/engine/state/invariants-foundation.ts]]:73). | source-verified |
| NAV | Inventory and liabilities in `NavBreakdown` ([[../../../src/farmbench/engine/scoring.ts]]:70-116). | source-verified |
| Persistence | `field.lime` status and `field.soil.ph` persist across ticks and the year boundary. | source-verified |
| Second season | Staleness uses the latest test date ([[../../../src/farmbench/engine/soil-grading.ts]]); a retest clears the stamp. | source-verified |
| Economic reconciliation | pH response is provisional (soil.ts:715-718); no committed lime payback benchmark. | source-verified (absence) |

## Source-derived arithmetic

- At 3,500 ¢/t, 2 t/ac costs ≈ 7,000 ¢/ac.
- At pH 5.5, 2 t/ac takes pH to 6.8 and `phQualityFactor` from ≈0.85 to 1.0 (soil.ts:737-744) — a 15% quality-lift ceiling.
- This bounds the upside; whether 7,000 ¢/ac is recovered depends on the stand value, which no committed calibration fixes.

## Stage verdict

**Partial.** Accounting, invariants and persistence are supported; **economics are not evidenced** (L-6), and no 365-day run was executed.
