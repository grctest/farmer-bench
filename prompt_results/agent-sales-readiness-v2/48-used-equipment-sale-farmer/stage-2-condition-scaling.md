# Stage 2 - Condition scaling

Question: trace `resaleValueAtCondition` and `fullConditionValueCents`; does condition actually move the quote?

## What works

- `fullConditionValueCents(machine)` is the stable basis: a stamped `fullConditionValueCents` (or `fullResaleValueCents`) is returned as-is, else it divides the current resale by condition (`src/farmbench/engine/machinery.ts:525-539`).
- `resaleValueAtCondition(asset, condition)` = `fullConditionValueCents x clamp(condition,0..100)/100` (`machinery.ts:541-552`). Condition moves the quote linearly from the stable basis.
- The sale quote is `machineSaleQuoteCents(machine, asOf)` = `realisticResaleValueCents(machine, machine.condition, asOf)`, which applies condition once, then hours/age depreciation and the 25% used-sale haircut (`machinery.ts:618-640`, `1975-1990`).
- Every condition write routes through `withRecomputedResale` (`machinery.ts:599-608`), so `condition` and `resaleValueCents` cannot drift after wear, repair, shop work, fire or calibration. `repairMachine` uses it (`machinery.ts:501-513`).
- `USED_MACHINE_CONDITION = 58` is the used-market arrival condition (`machinery.ts:692`), consumed by the equipent acquisition path.

## What is broken or missing

- No defect: condition is applied exactly once in the sale quote (the handler comment at `src/farmbench/tools/registry/machinery.ts:1512-1514` states this and the code matches).
- Note: the repair quote is priced from the full-condition basis, not the current resale (`lat.md/machinery-labor.md` wear paragraph), so repairing a cheap machine is not a NAV arbitrage - intended.

## Fix

No fix required.
