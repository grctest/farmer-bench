# Stage 4 — Settings and calibration (365-day / 1 h)

**Stage verdict: Partially functional.** The 365-day stamp, 1 h worker-hour charge and overdue flag are live, but the planter's population error and uneven-emergence penalty are consumed **only as notice text** — no stand or settlement uses them. A no-kind calibration call grants unlimited free +1 condition.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| Exposed — `calibrate_equipment` | `calibrateToolEntry` `tools/registry/machinery.ts:841`; schema keys `kind`, `machineId`, `workerId` (`input-schema-fallbacks.json`) | source-verified | PASS |
| `CALIBRATION_KINDS` includes planter | `engine/calibration.ts:35-40` | source-verified | PASS |
| Interval 365 days, 1 h | `CALIBRATION_INTERVAL_DAYS` `engine/calibration.ts:56-63`; `CALIBRATION_WORKER_HOURS` `:46-53` | source-verified | PASS |
| Stamp + next due + worker pay | `tools/registry/machinery-logistics.ts:143-176` | source-verified | PASS |
| Overdue detectable | `calibrationOverdue` `engine/calibration.ts:202-230` | source-verified | PASS |
| `planterSeedErrorPct` / `unevenEmergencePenaltyPct` reach stands/settlement | Only `engine/machinery-system.ts:691-701` (notice message); absent from `applyPlantCompletion` `engine/crop-completion.ts:438-678` and `applyFieldOperationCompletion` `engine/crop-operations.ts:1000-1317` | source-verified | FAIL (F1) |
| `PLANTER_UNCALIBRATED` enabling tool | Notice emitted `engine/machinery-system.ts:692-701`; no mapping in `NOTICE_TOOL_BY_CODE` `engine/observe-alerts.ts:1495-1547` | source-verified | FAIL (F11) |
| No-kind calibration free condition | `tools/registry/machinery-logistics.ts:64-74` (+1 condition, no cost, no cooldown) | source-verified | FAIL (F3) |
| 1 h posts once per interval | Worker hours via `updateWorkerDay` `:128-142`; owner path unpriced `:104-106` | source-verified | PARTIAL |

## Full trace

- **Public tool / action + exact schema:** `calibrate_equipment` action `calibrate`, generated schema with `kind` (planter|sprayer|combine|tyres), `machineId`, `workerId`/`operator`.
- **Registration / availability predicate:** `calibrateToolEntry` in `machineryToolEntries` `tools/registry/machinery.ts:841`; filtered by `availableToolsForState` `tools/registry.ts:498-517`.
- **Handler:** `tools/registry/machinery-logistics.ts:143-176`; no-kind branch `:64-74`.
- **Engine mutation:** `machine.calibrationDays[kind] = dayOrdinal(...)` `:145-148`; `updateWorkerDay` hours `:128-142`; no-kind branch calls `withRecomputedResale(candidate, condition+1)` `:67`.
- **Scheduler / Night caller:** `applyCalibrationConsequences` (private) `engine/machinery-system.ts:620-716`, invoked each tick at `:297`; uses `calibrationOverdue` `:643-644`; planter branch `:690-702`.
- **Persisted state + invariants:** `calibrationDays` on `MachineState`; bounded seams in `engine/state/invariants-foundation.ts`; `runTick` `engine/tick.ts:88-113`.
- **Observation / alert:** `get_machinery_status` exposes `calibrationDays` `:288`; the `PLANTER_UNCALIBRATED` notice has no `noticeEnablingTool` mapping (`engine/observe-alerts.ts:1550-1556`).
- **Ledger / NAV settlement:** hired-worker pay accrues `:133,169`; owner hours unrecorded in cash `:103-106`; planter overdue posts **no** cash/NAV debit (contrast sprayer waste post `engine/machinery-system.ts:659-677`).
- **Exact source symbols:** `engine/calibration.ts#CALIBRATION_KINDS:35`, `#CALIBRATION_INTERVAL_DAYS:56`, `#calibrationOverdue:202`, `#planterSeedErrorPct:233`, `#unevenEmergencePenaltyPct:103`; `engine/machinery-system.ts#applyCalibrationConsequences:620`; `tools/registry/machinery-logistics.ts` calibrate entry `:143-176`.
- **Evidence class:** source-verified; prior-audit calibration IDs are historical only; no runtime probe.
