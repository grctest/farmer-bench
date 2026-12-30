# Stage 2 — Condition scaling

Trace `resaleValueAtCondition` and `fullConditionValueCents`; does condition actually move the quote?

## Code path

- `fullConditionValueCents(machine)` (`src/farmbench/engine/machinery.ts:488`)
  returns the stamped `fullConditionValueCents` basis via
  `assetFullConditionValueCents` (`machinery.ts:463`), falling back to
  `resaleValueCents * 100 / condition`.
- `resaleValueAtCondition(asset, condition)` (`machinery.ts:493`) is
  `round(fullCondition * clamp(condition,0,100) / 100)`.
- `realisticResaleValueCents` (`machinery.ts:569`) feeds the condition-scaled
  figure into `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts:122`): wear `min(0.6, engineHours/5000)`,
  aging `min(0.4, ageYears*0.05)`, then the retained
  `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`machinery.ts:1974`).
- `machineSaleQuoteCents` (`machinery.ts:1982`) is `realisticResaleValueCents(machine, machine.condition, asOf)`.
- `withRecomputedResale` (`machinery.ts:550`) is the single condition write used
  by wear/repair/cold exposure.

## Live callers

- `sell_machine` handler (`src/farmbench/tools/registry/machinery.ts:1562`,
  `:1650-1700`) calls `machineSaleQuoteCents` and
  `resaleValueAtCondition` for the reported `conditionAppliedCents`.
- `get_machinery_status` (`machinery.ts:850-865`) publishes
  `resaleValueCents`, `fullConditionValueCents`, `conditionAtResaleCents`,
  `saleQuoteCents`.
- `observe-views` asset-sales slice (`observe-views.ts:2798`) calls
  `realisticResaleValueCents`.
- `applyMachineWear` → `withRecomputedResale` (machinery wear path).
- No documented helper is callerless.

## Probe (`--seed 1`, fixed)

Condition ladder on opening `combine_class7` (full-condition basis 9,166,667c):

| condition | `resaleValueAtCondition` |
|---|---|
| 100 | 9,166,667 |
| 75 | 6,875,000 |
| 50 | 4,583,334 |
| 25 | 2,291,667 |
| 0 | 0 |

At the machine's actual condition 60 it is 5,500,000c; the 0.82 hours-wear
clamps at 0.6, aging is 0.20 (4 years), and the 0.25 haircut yields
`5,500,000 * (1 - 0.6 - 0.2) * 0.75 = 825,000` — exactly the `grossCents` that
`sell_machine` returned. Repair economics:
`conditionGain 20` → `dealerRepairQuoteCents 165,000`, `repairValueGainCents
275,000`; `conditionGain 40` → 330,000 vs 550,000.

## Verdict

**Pass.** Condition is a live scalar on the quote, applied exactly once
(probe gross 825,000 matches `machineSaleQuoteCents(machine)`), and condition
writes recompute resale through one writer. Evidence: `runtime-probed` (seed 1)
+ `source-verified`.

