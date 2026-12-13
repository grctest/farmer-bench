# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; the cited code paths do not depend on the seed), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No test suite, check chain, dispatcher probe, model provider or lat CLI was run. Evidence is source + committed artifacts only.

## What was verified

- `openRepairJob` requires `onHandParts >= 1` before opening and consumes exactly one part (`src/farmbench/engine/shop.ts:312-314`, `:332-334`).
- `onHandParts` excludes in-transit arrivals (`src/farmbench/engine/shop.ts:214-221`).
- `completeRepairJob` gates on the ready ordinal and applies `repairMachine` (`src/farmbench/engine/shop.ts:407-447`).
- `openRepairJob` prices on `fullConditionValueCents` (`src/farmbench/engine/shop.ts:325-328`), while `repair_machine` charges `dealerRepairQuoteCents` (current resale) (`src/farmbench/engine/machinery.ts:1098-1108`, `:1210-1214`).
- `repairValueGainCents` uses the appraisal basis (`src/farmbench/engine/machinery.ts:1119-1132`), and `repair_machine` applies the condition write at open (`src/farmbench/tools/registry/machinery-repair.ts:367-386`).
- `assetDebtHaircutPct` has no caller outside public barrels (`src/farmbench/engine/upkeep.ts:262-269`).
- `dueWindowOpen` has no live caller; the chore path does not gate on it (`src/farmbench/tools/registry/labor.ts:119-151`, `:159-215`).
- `openRepairJob` has no same-machine guard and consumes a part at condition 100 (`src/farmbench/engine/shop.ts:289-404`).
- `partsStatus` `'ordered'` is unreachable in `openRepairJob` (`src/farmbench/engine/shop.ts:312-316`, `:365`).

## What was not verified

- No dispatcher run, so tool success paths are inferred from handler code, not executed.
- No seeded run to measure the NAV pump magnitude of F-H1.
- No invariant sweep executed; validation rules were read, not run.

## Queries used (rg/grep equivalents)

- `openRepairJob|completeRepairJob|onHandParts|partsStatus` under `src/farmbench`.
- `repairQuoteCents|fullConditionValueCents|dealerRepairQuoteCents|repairValueGainCents|machineRepairQuote` under `src/farmbench`.
- `assetDebtHaircutPct|dueWindowOpen|deferUpkeepItem` under `src/`.
- `choreTargetError|applyChoreEffect` in `src/farmbench/tools/registry/labor.ts`.
- `realisticResaleValueCents|withRecomputedResale|repairMachine` in `src/farmbench/engine/machinery.ts`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Shop open refuses without on-hand parts | source-verified | `src/farmbench/engine/shop.ts:312-314` |
| Shop quote uses full-condition basis | source-verified | `src/farmbench/engine/shop.ts:325-328` |
| Repair charge uses current resale basis | source-verified | `src/farmbench/engine/machinery.ts:1098-1108`, `:1210-1214` |
| NAV uplift uses appraisal basis | source-verified | `src/farmbench/engine/machinery.ts:1119-1132` |
| Condition write happens at open | source-verified | `src/farmbench/tools/registry/machinery-repair.ts:367-386` |
| Debt haircut has no caller | source-verified | `src/farmbench/engine/upkeep.ts:262-269` |
| Due window gates nothing | source-verified | `src/farmbench/tools/registry/labor.ts:119-151` |
| Duplicate shop jobs allowed | source-verified | `src/farmbench/engine/shop.ts:289-404` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none new; historical none.
