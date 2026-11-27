# Verification — milk-component and SCC farmer

## Evidence classes

- **source-verified**: all stage claims, read from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, `bun test`, check chain, CLI, season run or provider. Runtime behavior **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; `standard` herd detail and `realism_v1` cohort/individual tested separately; default opening with at least one dairy herd; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`dailyMilkKg`/`lactationCurveFraction`/`shouldDryOff`/`deriveMilkComponents`/`milkSccDiscountFactor`/`milkSettlementValueCents`/`milkComponentPricing`/`dairyTankTick`/`nextTankTempC`/`tankDumpShare`/`tankDumpNotice`/`milkAndBlock`/`rebreedingStatus`/`dryOffEconomics` (`engine/dairy-operations.ts`), `woodLactationYieldLbPerDay`/`CALIBRATED_DAIRY` (`engine/calibrated-livestock.ts`), `HEALTH_TASKS`/`scheduleHealthProgramme`/`runHealthDiagnostic`/`dueHealthTasks` (`engine/herd-health-programme.ts`), `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`), `manageLivestock` collect (`tools/livestock/registry-livestock.ts`), `manage_dairy` (`tools/registry/animal-care.ts:1679`), `routineOperatorSkill` (`engine/routine-husbandry.ts`), `checkLivestockSaleAllowed` (`engine/livestock-health.ts`), `matchingWithdrawalActive` (`engine/food-safety.ts`), `livestockSaleGate` (`engine/livestock-sale-gate.ts`).

## Searches performed

`skillFactor` → only `dairy-operations.ts` declaration/use and an unrelated `task-assignments.ts` field (grounds MC-02). `tankTempC`/`milkAndBlock` in both handlers → collect uses persisted value, sale clamps at `TANK_TEMP_SAFE_MAX_C` (grounds MC-01). `welfareHerds` → filtered by milk product species only, so no cross-species dilution of tank temperature.

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. No runtime success is claimed.
