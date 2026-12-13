# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Ledger | Single balanced posting | `crop_protection` debit / `cash` credit; cash re-derived from the ledger | `src/farmbench/engine/beneficials.ts` (189-201, 215-218) |
| Invariants | Cap, unique ids, valid ids, window bounds | `assertCropAnimalCareState` throws on >6 active, duplicate id, unknown id or `untilDay` outside `[releasedDay, 365]` | `src/farmbench/engine/state/invariants-extra.ts` (448-496) |
| Inventory invariant | Lot quantity bounded | Beneficial lots must be finite and non-negative | `invariants-extra.ts#assertHistoryAndGradedLots` (2137-2145) |
| Tick durability | Invariants run each tick | `assertStateInvariants(current)` inside `runTick` | `src/farmbench/engine/tick.ts` (117); `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) |
| Second season | Expired records do not lock the cap | Active-only cap | `beneficials.ts` (152-158) |
| Repeat run | Fixed-seed 365-day run | **Not performed** in this audit | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Release cost: 1,800c/acre (`BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre`), charged on the field's whole acreage.
- Soybean reference: 70 bu/ac ceiling at 1,150c/bu (`src/farmbench/catalog/data/crops/soybean.json`) = 80,500c/ac gross at full yield.
- Soybean aphid publishes `maxYieldLossPct: 0.2` and `treatmentCostCentsPerAcre: 2200` (`src/farmbench/engine/pests.ts` 363-374), so the ceiling loss is ~16,100c/ac at full pressure.
- A 0.35 efficacy release removes 35% of the quality loss at most: ~5,635c/ac saved at full aphid pressure versus 1,800c/acre cost. The break-even is roughly a 32% share of the full aphid loss (1,800 / 5,635), i.e. only above a pressure band that the source cannot pin down without a run.
- These bounds ignore the LB-01 conditionality, the spray alternative (2,200c/acre at 0.8 efficacy) and the actual quality-to-yield curve, so they neither establish nor refute entity profitability.

## Trace

The release posts once at action time and the suppression changes only the harvest quality computation; there is no recurring charge and no NAV asset carried for an active release. Invariants validate the record every tick, and the active-only cap makes a second season reachable. What remains unproven is the 365-day economics and a terminal-state run; the audit rules forbid running the app or dispatcher probes, so this stays **not established**.

## Findings

None beyond LB-01 (stage 4), which materially affects the economic claim. No money-minting or invariant-breaking path was found.

## Regression scenarios

- Positive: invariant audit over a state with 6 active releases passes; a 7th is rejected.
- Negative: a state with duplicate release ids or `untilDay > 365` throws in `assertCropAnimalCareState`.
