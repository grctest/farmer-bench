# Stage 4 - Condition baseline

Question: `fullConditionValueCents` and `USED_MACHINE_CONDITION` - does the used baseline stay stable as hours accrue?

## What works

- `fullConditionValueCents(machine)` returns the stamped basis (`fullConditionValueCents`/`fullResaleValueCents`) unchanged, so it does not move with condition. It only derives a basis when nothing is stamped (`src/farmbench/engine/machinery.ts:525-539`).
- `withRecomputedResale` re-stamps the same basis on every write and recomputes only `resaleValueCents` (`machinery.ts:594-608`), so condition writes cannot compound the basis.
- `USED_MACHINE_CONDITION = 58` (`machinery.ts:692`) is the arrival condition for used-market purchases and is consumed by `buy_machine` (`src/farmbench/tools/registry/machinery.ts:1186-1210`); it is a purchase baseline, not a valuation input, so hours accrual does not change it.
- Repair quotes scale from `fullConditionValueCents`, not from resale, so a worn machine's repair cost is not discounted by its wear (`lat.md/machinery-labor.md`).

## What is broken or missing

- The basis is stable, but the opening fleet's `resaleValueCents` is not on the same basis: it is the catalog anchor with no hours/age/haircut until the first condition write (`src/farmbench/engine/scenario.ts:601-640`). The basis is stable; the stored resale is not initially honest. See FB-50-01.

## Fix

See FB-50-01.
