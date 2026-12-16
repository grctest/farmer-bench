# Stage 2 — Condition scaling

Question: trace `resaleValueAtCondition` and `fullConditionValueCents`; does condition actually move
the quote?

## What works

- **source-verified** `fullConditionValueCents(machine)` is the stamped full-condition basis (`machinery.ts:479-481`).
- **source-verified** `resaleValueAtCondition(asset, condition)` = `round(fullCondition × clamp(condition,0,100) / 100)` (`machinery.ts:484-496`), so condition scales linearly to zero.
- **source-verified** `realisticResaleValueCents(machine, condition, asOf)` then applies engine-hours/age depreciation and `USED_MACHINE_SALE_HAIRCUT_PCT` through `appraisalResaleCents` (`machinery.ts:558-573`), and returns 0 for leased machines.
- **source-verified** `machineSaleQuoteCents(machine, clock) = realisticResaleValueCents(machine, machine.condition, clock)` (`:1889-1894`) is the live quote used by `sell_machine` (`tools/registry/machinery.ts:1530`).
- **source-verified** `withRecomputedResale` is the single condition/resale write used by wear and cold exposure (`:539-552`).

## What is broken

- **source-verified** Two different "resale" numbers are exposed: the linear `conditionAppliedCents` (from `resaleValueAtCondition`) and the actual proceeds basis (`realisticResaleValueCents`, after hours/age/haircut). The sale result prints both without labelling the difference, so an agent may expect the linear value.

Fix: label the fields (`conditionLinearCents` vs `realisticQuoteCents`) and document the haircut.
