# Stage 5 - Health and biosecurity

## Verdict

**Fully functional** for varroa, treatment, withdrawal, residue and queen health, with one capacity gap: chores are checked for an available worker but do not spend worker hours (HB-06, stage 7). Treatment efficacy, treatment length and withdrawal are catalog-owned; callers cannot self-report mite load, efficacy or queen status.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=treat` (`inventoryLotId`, optional `force`), `action=requeen` (`inventoryLotId`), `get_bee_treatment_guard` | `manageBeesTreat`, `manageBeesRequeue`, `beesToolEntries` | source-verified |
| Reachable | Treat needs a live colony, no active treatment/withdrawal, a `mite-treatment` lot, and no honey on the hive unless `force`; requeen needs a live **queenless** colony and a `requeening` lot | `manageBeesTreat`, `manageBeesRequeue` | source-verified |
| Executed - mite growth | Every tick `miteGrowth = 0.001 * varroaSeasonFactor(day, tMaxC) * MITE_SEASONAL_GAIN / 4`, scaled by a health feedback floor of 0.15; level is clamped to 1 | `src/farmbench/engine/bees.ts#updateColony`, `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor` | source-verified |
| Executed - damage | Above `MITE_HEALTH_DEBIT_THRESHOLD = 0.5` health loses 0.5/tick; at or below it health recovers +1/tick | `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` | source-verified |
| Executed - treatment | The tool applies immediate efficacy 0.83 and stores the treatment; the tick applies 0.92 cumulative after `mite_treatment_days = 42` and clears it. `efficacy`/`withdrawalDays` caller args are echoed as ignored | `manageBeesTreat`, `createApiarySystem` | source-verified |
| Effective - withdrawal | Withdrawal is `(42 + 14) * 4 = 224` ticks. Harvest refuses any colony with honey in withdrawal (`LABEL_VIOLATION`); every honey outlet calls `honeyTradeBlocked` -> `apiarySaleBlocked`, which holds lots on the withdrawal clock or a residue flag | `manageBeesTreat`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` | source-verified |
| Effective - forced treatment | `force` zeroes the colony honey, sets `chemicalResidueViolation`, posts a balanced loss entry at catalog honey value and a 5-point buyer-standing hit; the residue block is cleared only by `clear_honey_residue` after disposal or a verified re-sample | `manageBeesTreat`, `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` | source-verified |
| Executed - queen | Annual failure 0.175 is applied at morning checkpoints on days 30/120/240 with per-checkpoint probability `1-(1-0.175)^(1/3)`; queenless colonies lose 7.5%/week; requeening sets `recovering` for 25 days, then queenright, with population recovery capped at starting population | `createApiarySystem`, `manageBeesRequeue` | source-verified |
| Observable | Alerts publish mite load with the damage gate, queenless state with the requeen tool, withdrawal window, smoke taint and water stress | `apiaryAlerts` | source-verified |
| Durable | Mite level, treatment, withdrawal, queen status, requeen deadline and recovery cap are persisted and validated by the apiary invariants | `src/farmbench/engine/state/invariants-livestock.ts` | source-verified |

## Trace

The mite clock has three independent authorities and they agree on units: the catalog owns 0.001/day, 42 treatment days, 14 post-treatment days, 0.83/0.92 efficacy and 0.175 queen failure; `varroaSeasonFactor` owns the warm-brood bell peaking at day 190; `MITE_SEASONAL_GAIN = 26` converts the catalog rate into a season-scale pressure. The result is that an untreated colony crosses the 0.5 damage gate during the brood peak and then loses 0.5 health/tick.

Treatment is a state machine, not an instant cure: the tool records the start and applies the immediate knockdown, the tick applies the cumulative knockdown at day 42, and the withdrawal clock (56 days total) keeps honey off every outlet until it expires. A forced treatment deliberately destroys the supers and leaves a residue flag that blocks sale until cleared.

The prompt's "treatment due at day 42" is a misreading of the catalog: 42 is the treatment course length, and 42+14 = 56 is the calibrated withdrawal (`CALIBRATED_APIARY.varroaWithdrawalDays = 56`).

## Findings

None specific to this stage beyond HB-06 (chore labour, stage 7).
