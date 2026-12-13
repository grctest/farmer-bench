# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ledger | Single balanced posting | `crop_protection` debit / `cash` credit | `src/farmbench/engine/beneficials.ts` (189-201, 215-218) |
| Invariants | Cap, unique ids, valid ids, window | `assertCropAnimalCareState` | `src/farmbench/engine/state/invariants-extra.ts` (448-496) |
| Inventory | Non-negative beneficial lots | `assertHistoryAndGradedLots` | `invariants-extra.ts` (2137-2145) |
| Tick durability | Invariants each tick | `runTick` -> `assertStateInvariants` | `src/farmbench/engine/tick.ts` (117); `src/farmbench/engine/state/invariants.ts` (121) |
| Second season | Active-only cap | `beneficials.ts` (152-158) |
| Fixed-seed 365-day run | **Not performed** | - | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Release cost: 2,200c/acre (`BENEFICIAL_PROFILES.lacewing.costCentsPerAcre`), whole-field acreage.
- Corn reference: 220 bu/ac at 460c/bu (`src/farmbench/catalog/data/crops/corn.json`) = 101,200c/ac gross; corn rootworm `maxYieldLossPct: 0.25` (`pests.ts` 349-361) -> ~25,300c/ac ceiling loss; 30% efficacy -> ~7,590c/ac saved at full pressure; break-even ~29% of the full loss.
- Soybean reference: 70 bu/ac at 1,150c/bu = 80,500c/ac; aphid `maxYieldLossPct: 0.2` -> ~16,100c/ac ceiling; 30% -> ~4,830c saved; break-even ~46% of the full loss.
- The sprayed alternative is 2,600c/acre at 0.75 efficacy on rootworm and 2,200c/acre at 0.8 on aphid, so the release is cheaper but weaker per acre; whether it pays depends on pressure and on LW-01.

## Trace

One charge at action time; no recurring cost and no NAV asset. The suppression changes only the harvest quality computation. Invariants run every tick and the cap is active-only, so a second season is reachable. The 365-day economics and terminal state remain unproven because no run was performed.

## Findings

None beyond LW-01 (stage 4) and LW-06 (stage 6). No money-minting or invariant-breaking path was found.

## Regression scenarios

- Positive: 6 active releases pass the invariant; a 7th is rejected.
- Negative: duplicate ids or `untilDay > 365` throw.
