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
