# 7. Profit

**Stage verdict: wiring source-verified; economics NOT verified.** The cost and benefit channels are all live (scouting cash/hours, spray treatment charge + product consumption, pest-driven daily quality → yield, disease → grade, harvest → inventory → sale cash → NAV). No fixed-seed 365-day run was executed, so neither profitability nor the threshold-vs-calendar comparison is established at runtime.

## Scope

Scouting and treatment costs plus avoided pest loss into crop quality, harvest grade, inventory value, sale cash and NAV; threshold discipline vs calendar spraying vs no-treatment control.

## Evidence matrix

| Channel | Evidence | Class |
|---|---|---|
| Scouting cost | `scout_field_visit` → `payCash(scoutingCostCents(acres))` and `addOwnerHours`; free `scout_field` charges nothing. 40-ac opening field = 2,500¢ + 0.75 owner-hours. | source-verified |
| Treatment cost | `weedCompletionCharges` → `pestTreatmentChargeCents(profile, acres)` posted by `settleAgronomyCharges` → `postLedgerEntry(crop_protection, cash)`; product litres consumed from inventory in `applySprayWorkOrder`. | source-verified |
| Pest → yield | `fieldPestQuality` (per-tick geometric daily quality product) → `yield.ts#biologicalYield` → `harvestedYield`; `createAgronomySystem` passes the selected profile's guild pressure and `pestQ`. | source-verified |
| Pest → grade | harvest `diseaseFactor` and `diseaseGrade` (`crop-completion-harvest.ts`); `pestSettlementEconomics` pricing is applied where a non-disease profile reaches settlement. | source-verified |
| Inventory → cash | `harvestToInventory` creates the lot; `sellSpotLot` (`engine/markets.ts:951`) prices from persisted lot grade/quantity; ledger credit. | source-verified |
| NAV | `scoreFarmRun` (`engine/scoring.ts:1408`) includes inventory and assets; `postLedgerEntry` maintains cash = ledger balance (checked by `assertSummaryInvariants`). | source-verified |
| No-treatment control | `fieldPestQuality` without any completed spray uses the pressure branch (floor = `pestQualityFloor`), so an unsprayed susceptible crop loses up to `maxYieldLossPct` of the daily quality product. | source-verified |

## Source-derived economics (not a run)

Catalogue values (2026-12-29 `catalog/data/crops`, `crop_protection.json`, `engine/pests.ts`):

- Corn gross value = 220 bu/ac × 460¢ = **101,200¢/ac**.
- `corn_rootworm`: treatment cost 2,600¢/ac; `maxYieldLossPct` 0.25; efficacy 0.75 → preventable loss at full pressure 18,975¢/ac, break-even pressure **0.137**.
- `waterhemp`: 1,800¢/ac; 0.30 × 0.85 × 101,200 = 25,806¢/ac, break-even **0.070**.
- `gray_leaf_spot`: 3,000¢/ac; 0.18 × 0.65 × 101,200 = 11,840¢/ac, break-even **0.253**.
- Mechanical weeder 800¢/ac (no chemical), hoe 1,400¢/ac, herbicide 2,800¢/ac — the scouting `weedLadder` publishes these cost-ordered.

At these numbers a single justified pass costs ~2.6% of corn gross value while the preventable band is up to ~19% of gross; a calendar program of 3–5 passes per crop would spend roughly 5,000–13,000¢/ac more than a threshold program and also accrue resistance steps. **This arithmetic supports the design intent but is not evidence of seed-1 profitability** — weather, pressure realisations, resistance compounding, and label/PHI timing all require a runtime probe.

## Trace

- Cost path: `payCash` / `postLedgerEntry` (`engine/ledger.ts#postLedgerEntry`) → `finance.cashCents` → NAV via `accountBalanceCents`.
- Benefit path: Night tick `createAgronomySystem` → `fieldPestQuality` → `cropStand.cumulativeQuality` → harvest `biologicalYield` → `harvestGrade` → `harvestToInventory` → `sellSpotLot` → `postLedgerEntry` → `scoreFarmRun`.
- Settlement and durability: every posting keyed by order id; `assertSummaryInvariants` checks `accountBalanceCents(cash) === finance.cashCents`; `scoreFarmRun` runs the collapse tree.

## Findings touched

- IPM-01, IPM-04, IPM-07 directly change the cost/benefit of the persona (unchecked activation, blocked rotation, over-treatment advice).

## Economic result

**Not verified.** No seed/run was executed; the comparison above is source arithmetic only.
