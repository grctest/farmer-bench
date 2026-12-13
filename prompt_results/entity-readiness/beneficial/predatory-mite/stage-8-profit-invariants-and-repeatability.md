# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ledger | Single balanced posting | `crop_protection` debit / `cash` credit | `src/farmbench/engine/beneficials.ts` (189-201, 215-218) |
| Invariants | Cap, unique ids, valid ids, window | `assertCropAnimalCareState` | `src/farmbench/engine/state/invariants-extra.ts` (448-496) |
| Inventory | Non-negative lots | `assertHistoryAndGradedLots` | `invariants-extra.ts` (2137-2145) |
| Tick durability | Invariants each tick | `runTick` -> `assertStateInvariants` | `src/farmbench/engine/tick.ts` (117); `src/farmbench/engine/state/invariants.ts` (121) |
| Second season | Active-only cap | `beneficials.ts` (152-158) |
| Fixed-seed 365-day run | **Not performed** | - | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Release cost: 2,000c/acre.
- Corn reference: 220 bu/ac at 460c/bu (`src/farmbench/catalog/data/crops/corn.json`) = 101,200c/ac gross; corn rootworm `maxYieldLossPct: 0.25` (`pests.ts` 349-361) -> ~25,300c/ac ceiling loss; 25% efficacy -> ~6,325c/ac saved at full pressure; break-even ~32% of the full loss.
- The sprayed alternative is 2,600c/acre at 0.75 efficacy on rootworm, so the release is cheaper but much weaker per acre; it pays only in a narrow pressure band, and PM-01 can zero the benefit.
- These bounds ignore the quality-to-yield curve, timing and the settlement conditionality.

## Trace

One charge at action time; no recurring cost and no NAV asset. Invariants run every tick and the cap is active-only, so a second season is reachable. The 365-day economics and terminal state remain unproven because no run was performed.

## Findings

None beyond PM-01. No money-minting or invariant-breaking path was found.

## Regression scenarios

- Positive: 6 active releases pass; a 7th is rejected.
- Negative: duplicate ids or `untilDay > 365` throw.
