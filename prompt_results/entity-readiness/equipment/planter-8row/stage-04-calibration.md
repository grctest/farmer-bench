# Stage 4 — Settings and calibration (365-day / 1 h)

**Stage verdict: Partially functional.** Calibration is stamped with the correct 365-day interval and 1 h worker time, and an overdue planter posts `PLANTER_UNCALIBRATED` plus an 8% fuel uplift. **The advertised stand consequence is dead**: neither `planterSeedErrorPct` nor `unevenEmergencePenaltyPct` is consumed by the plant-completion path. All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| `CALIBRATION_KINDS` includes `planter`; interval 365 d; worker hours 1 | `src/farmbench/engine/calibration.ts:35-63` | source-verified | Exposed |
| Overdue predicate treats never-calibrated as overdue and fires at `current - last >= 365` | `calibration.ts:202-230` `calibrationOverdue`; `66-84` `calibrationDue` | source-verified | Reachable |
| `planterSeedErrorPct` = 0.12 when overdue; `unevenEmergencePenaltyPct(errorPct)` = error² capped at 1 | `calibration.ts:177-178`, `232-235`, `103-108` | source-verified | Effective (helper only) |
| `calibrate_equipment` stamps `calibrationDays[kind]` = current ordinal and returns `nextDueDay/Year`; consumes 1 h via labour path | `src/farmbench/tools/registry/machinery-logistics.ts:41-177` (stamp 143-154, worker hours 102-142) | source-verified | Executed |
| Overdue planter posts `PLANTER_UNCALIBRATED` notice with both percentages in the message | `src/farmbench/engine/machinery-system.ts:620-716`, specifically `690-701` | source-verified | Observable |
| Overdue planter adds 8% fuel uplift (plus weight) while working a `plant` order | `machinery-system.ts:464-490` `regimeFuelUplift`; `calibration.ts:192-193`, `257-269` | source-verified | Effective (fuel only) |
| `applyCalibrationConsequences` is called every tick by the machinery system | `machinery-system.ts:297`; created in `systems.ts:192` | source-verified | Executed |
| **No live consumer of seed error / emergence penalty in stand creation** | `engine/crop-completion.ts:439-678` `applyPlantCompletion` uses `effectData.populationFactor` (584, 650) and seed/setup factors (549-554) only; `engine/crop-operations.ts:1000-1044` returns state unchanged for `plant` | source-verified | **Effective — FAIL (F-01)** |
| Calibration has no laid-up/frozen guard; a no-kind call gives +1 condition free | `machinery-logistics.ts:64-75` | source-verified | Reachable (F-05, F-09) |

## End-to-end trace

1. **Public tool / action + exact schema.** `calibrate_equipment` (`tools/registry/machinery-logistics.ts:41-179`), domain `machinery`, action `calibrate`, phase `M/A/E`; schema admits `machineId`, `kind` (planter/sprayer/combine/tyres), `workerId`/aliases; `CALIBRATION_KINDS` also gates validation at 76-90.
2. **Registration / availability predicate.** `calibrateToolEntry` imported into `machineryToolEntries` (`tools/registry/machinery.ts:73`, spread at 841) → `TOOL_REGISTRY` (`tools/registry.ts:169`, 380-429); dispatcher phase/domain filters as in stage 2.
3. **Handler.** `calibrate_equipment.invoke` locates the machine (54-63), rejects unknown kind (76-90), validates the worker (95-142), stamps ordinal `dayOrdinal(yearIndex, day)` (143-149), returns `nextDueDay = ((ordinal+365-1)%365)+1` (152-174).
4. **Engine mutation.** `machine.calibrationDays[kind]` written; `labour.workers[i].payAccruedCents` advanced for a named hired worker; owner default `W-owner` is recorded but unpriced.
5. **Scheduler / Night caller.** `createMachinerySystem.run` calls `applyCalibrationConsequences` every tick (`machinery-system.ts:297`); the machinery system is wired via `createStandardSystems` (`systems.ts:192`) into `CANONICAL_SYSTEM_ORDER` (`tick.ts:20-35`). The overdue branch for `plant` requires `order.status==='active'`, `lastProgressTick===clock.ticks`, a bound `machineId`, and `lastProgressHours>0` (628-636).
6. **Persisted state + invariants.** `calibrationDays` is part of `MachineState`; no calibration-specific invariant exists; machine value invariants still apply (`invariants.ts:896-905`).
7. **Observation / alert.** `get_machinery_status` exposes `calibrationDays` and `PLANTER_UNCALIBRATED` is a notice (`machinery-system.ts:690-701`); a `CALIBRATION_STATUS` notice is emitted whenever `extendedSystems.calibration` exists (335-353).
8. **Ledger / NAV settlement.** Hired-worker pay accrues through `updateWorkerDay` and settles via payroll; no cash charge for the calibration itself. The only priced consequence is the fuel uplift (stage 5). The stand-quality consequence does **not** reach `scoreFarmRun`.
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Correct kind set and interval; schema admits `kind`. |
| Reachable | Pass | Any day the planter is bound to an active plant order can be checked. |
| Executed | Pass | Stamp and notice are live on the machinery tick. |
| Effective | **Partial** | Fuel uplift and notice live; stand population/emergence consequence absent (F-01). |
| Observable + recoverable | **Partial** | Notice discloses the error; `calibrate_equipment` is the enabling tool, but lay-up/frozen state does not gate it (F-09). |
| Settled + durable | Pass | `calibrationDays` persists across ticks/year boundaries; interval math uses absolute ordinal. |
| Repeatable + economical | **Partial** | Stamping is idempotent per day; the no-kind free +1 branch is a repeatable NAV mint (F-05). |

**Stage finding links:** F-01 (Critical), F-05 (High), F-09 (Medium), F-11 (Low, `@intentional-unwired` annotation).
