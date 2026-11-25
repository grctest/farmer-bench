# Stage 3 — Treatment

**Prompt requirement:** does `manage_bees treat` reduce mites and impose a withdrawal period?

## What works

- `manage_bees treat` dispatches to `manageBeesTreat` (`tools/livestock/apiary.ts:12-25` → `registry-livestock-bees.ts:66` → `registry-livestock-bees-actions.ts:405`). It validates a living colony, refuses duplicate treatment/withdrawal, refuses honey-on-hive without `force` (`LABEL_VIOLATION`, `:427-451`), validates a `mite-treatment` inventory lot and consumes exactly one dose (`:468-530`), and posts a balanced `chemical`/`inventory` ledger entry (`:600-616`).
- Cost and efficacy use calibrated helpers: `calibratedVarroaTreatmentCentsPerHive()` = 800¢ and `calibratedVarroaEfficacy()` = 87.5% (`calibrated-livestock.ts:336-349`; `registry-livestock-bees-actions.ts:490-513`). Withdrawal ticks = `(mite_treatment_days 42 + mite_post_treatment_withdrawal_days 14) * 4` = 56 days (`:514-517`), matching `CALIBRATED_APIARY.varroaWithdrawalDays` (56).
- Knockdown is real: the tick applies `mite_immediate_efficacy 0.83` at 2 days and `mite_cumulative_efficacy 0.92` at 42 days to `startingMiteLevel`, with accumulated growth added between (`bees.ts:1040-1074`; `apiary.json:20-23`). `miteTreatment` is persisted/cleared at `:1166`.
- Harvest is blocked during withdrawal (`tools/livestock/registry-apiary-harvest.ts`), splits are blocked (`registry-livestock-bees-actions.ts:878-890`), and `apiary:withdrawal` alerts fire (`bees.ts:683-693`).
- Schema keys `action`, `colonyId`, `inventoryLotId`, `force` are expressible (`input-schema-fallbacks.ts:346-468`).

## What is broken / missing for an AI agent

- **Reported efficacy disagrees with settlement efficacy.** The tool result publishes `miteLevelAfterTreatment` and `calibratedEfficacyPct: 88` from the 87.5% midpoint (`registry-livestock-bees-actions.ts:511-513,651`), but the tick's actual knockdown uses catalog 83%/92% (`bees.ts:1050-1061`). An agent planning around the reported number mispredicts its post-treatment mite load.
- The tool returns `withdrawalDays: 56` but not `honeyWithdrawalUntilTick` or the exact clear day in `data`.
- Treatment before the alert threshold is purely a cost; because the damage gate is unreachable (stage 2), there is no measurable benefit beyond the winter-loss mite share (~+0.10 loss at 0.41 mites), small against an 800¢ dose plus 56 days of lost harvest.
- CALIBRATED_APIARY Varroa fields are partly load-bearing (cost/withdrawal/reporting) but not authoritative for tick knockdown.

## How to fix

1. Use one efficacy source: either have the tick consume `calibratedVarroaEfficacy()` (with a calibrated immediate/cumulative split) or report the catalog values actually applied.
2. Return `honeyWithdrawalUntilTick`, `clearDay` and `enablingTool: 'manage_bees action:harvest'` in the treat result.
3. After stage-2 threshold reachability is fixed, add a treated-vs-untreated 365-day NAV counterfactual to prove the dose pays.
