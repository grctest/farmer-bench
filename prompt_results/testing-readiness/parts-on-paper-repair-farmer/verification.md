# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No bun test, check chain, model provider or lat CLI was run.

## What was verified

- `manage_shop` dispatches `due/order/open/complete/upgrade/status` (`src/farmbench/tools/registry/shop.ts`).
- `openRepairJob` refuses without on-hand parts and excludes in-transit parts (`src/farmbench/engine/shop.ts:214-221`, `:312-314`); `completeRepairJob` gates on `readyOrdinal` (`:407-447`).
- `shop.openRepairJob` prices on `fullConditionValueCents` (`:325-328`).
- `repair_machine` charges `dealerRepairQuoteCents` (current resale basis) while NAV gain is `repairValueGainCents` (same linear basis times an appraisal haircut) (`src/farmbench/tools/registry/machinery-repair.ts:267-282`; `src/farmbench/engine/machinery.ts:1045-1079`).
- `repair_machine` applies the condition write at open with `outOfService` and a future `readyTick` (`machinery-repair.ts:303-319`).
- `assetDebtHaircutPct` has no caller outside `public/engine.ts` and `public/engine-finance.ts`.
- `dueWindowOpen` has no caller outside the public barrels.
- `neglectUpliftPct` is consumed by machinery breakdown (`src/farmbench/engine/machinery.ts:754`, `:2020`).

## What was not verified

- No dispatcher run, so the positive NAV pump is proven by arithmetic from the source, not a seeded execution.
- No invariant sweep executed.
- No measurement of how many repairs fit in a 365-day horizon.

## Queries used

- `dealerRepairQuoteCents|repairQuoteCents\(|fullConditionValueCents\(` under `src/farmbench`.
- `dueWindowOpen|deferUpkeepItem|assetDebtHaircutPct` under `src/farmbench`.
- `openRepairJob|completeRepairJob|manage_shop` under `src/farmbench`.
- `neglectUpliftPct|deferredDebtPoints|upkeepDebtLevel` under `src/farmbench`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Parts gate at open | source-verified | `src/farmbench/engine/shop.ts:312-314` |
| Shop quote uses full basis | source-verified | `src/farmbench/engine/shop.ts:325-328` |
| Dealer quote uses current basis | source-verified | `src/farmbench/engine/machinery.ts:1045-1055` |
| NAV gain linear in condition times haircut | source-verified | `src/farmbench/engine/machinery.ts:565-580`, `:1066-1079` |
| Uplift booked at open | source-verified | `src/farmbench/tools/registry/machinery-repair.ts:303-319` |
| No haircut caller | source-verified | `src/farmbench/engine/upkeep.ts:265-269` |

## Enhancement pass

- Re-verified F-H1: `dealerRepairQuoteCents` (`machinery.ts:1045-1055`) still
  prices on `resaleValueAtCondition`, `repairValueGainCents` (`:1066-1079`) on
  `realisticResaleValueCents`, and the yard vendor still halves the charge
  (`machinery-repair.ts:309-312`). The handler's quote/charge block moved to
  `machinery-repair.ts:293-312` (was `:267-282`).
- Re-verified F-M1: the immediate condition write is now at
  `machinery-repair.ts:333-349` (was `:303-319`); `repairMachine`
  (`machinery.ts:448-457`) still writes condition at open.
- Re-verified F-M2/F-L1: `assetDebtHaircutPct` and `dueWindowOpen` still have no
  caller outside the public barrels; `defer_upkeep` still accepts caller due
  days (`finance.ts:748-751`).
- Re-verified F-L2: `openRepairJob` (`shop.ts:289-404`) still allows a second
  open job on one machine.
- New: NEW-01, a zero-gain repair at condition 100 still consumes a part and a
  bay slot (`shop.ts:315-334`).
- Not verified: no dispatcher run or invariant sweep; the NAV pump remains an
  arithmetic proof from source, not a seeded execution.
- Queries used:
  `dealerRepairQuoteCents|repairValueGainCents|repairMachine|openRepairJob|completeRepairJob`,
  `assetDebtHaircutPct|dueWindowOpen|deferUpkeepItem`, and targeted reads of
  `machinery.ts`, `machinery-repair.ts`, `shop.ts`, `upkeep.ts`, `finance.ts`,
  `labor.ts`.
- Evidence classes: all enhancement claims `source-verified`; no runtime or
  committed-artifact claims.
- Counts: 3 confirmed / 2 corrected / 0 invalidated / 1 new.
