# Stage 5 — Settings and calibration (best and worst)

**Gate result: Partially functional** (source-verified). The weeder correctly has no invented calibration interval, but the no-`kind` legacy branch of `calibrate_equipment` is an unlimited, free condition increase that inflates resale/NAV.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| No bogus weeder overdue interval | `CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` (`engine/calibration.ts#CALIBRATION_KINDS`, 35-40); `CALIBRATION_INTERVAL_DAYS` = 365/180/365/365 (`#CALIBRATION_INTERVAL_DAYS`, 56-63). `calibrationOverdue` fails closed on any other kind (`#calibrationOverdue`, 202-230). No `weeder` key exists. | SV |
| Genuine tolerance breach changes state | `calibrate_equipment` with `kind` stamps `machine.calibrationDays[kind] = dayOrdinal(...)` and consumes worker hours (`tools/registry/machinery-logistics.ts#calibrateToolEntry`, 91-149); `applyCalibrationConsequences` (`engine/machinery-system.ts#applyCalibrationConsequences`, 620-716) posts sprayer over-application waste and emits `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices; `regimeFuelUplift` (`machinery-system.ts:465-490`) applies overdue debits to fuel burn via `calibrationFuelUpliftPct` (`calibration.ts:257-269`). | SV |
| Working depth / tine spacing / tyre pressure | `configure_machine` validates and stamps `tyrePressureKpa` against `MACHINE_PHYSICS_BOUNDS` (`machinery-configure.ts:297-313, 329`); `implementWeightKg`/`ballastKg` are stamped (`249-296`). No weeder-specific depth or tine-spacing field exists in `MachineState` or `MachineConfigureState` — those settings are not simulated for this implement. | SV |
| **Critical defect** | `calibrateToolEntry.invoke` with no `kind` returns `withRecomputedResale(candidate, candidate.condition + 1)` with **no cash, no labour, no limit and no dedupe** (`machinery-logistics.ts:64-75`). Dispatcher idempotency keys include `roundsUsed`, phase and day (`runner/dispatcher.ts#idempotencyKey`, 774-793), so one increment is available in every interactive round of every day. Resale and NAV recompute from the full-condition basis on each call (`machinery.ts#withRecomputedResale`, 286-298; `scoring.ts:461-464`) → **MW-25-01**. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `calibrate_equipment` action `calibrate`, phase `M/A/E`, machinery domain. Generated schema keys include `kind`, `machineId`/`machine_id`, `workerId`/`worker_id`, `operatorId`, plus `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.json`; `fallbackArgKeysFor`, 574-590). |
| Registration / availability predicate | `calibrateToolEntry` (order 69) → `machineryToolEntries` → `TOOL_REGISTRY`; no `available`/`prerequisite` predicate. |
| Handler | `calibrateToolEntry.invoke` (`machinery-logistics.ts:50-177`): no-kind branch (64-75), kind branch (76-176) with worker fatigue/pay via `updateWorkerDay` (`engine/labor.ts#updateWorkerDay`). |
| Engine mutation | No-kind: condition +1 with recomputed resale. Kind: `calibrationDays[kind]` ordinal stamp and labour update only (no condition change). |
| Scheduler / Night caller | `applyCalibrationConsequences` runs on every machinery tick (`machinery-system.ts:297`); `regimeFuelUplift` reads the stamps for burn (`465-490`); overdue tyres notice is emitted there (`703-713`). |
| Persisted state / invariants | `machine.calibrationDays`, `machine.condition`, `machine.resaleValueCents`, `machine.fullConditionValueCents`; `assertStateInvariants` validates machine value bounds only, not calibration cadence or free condition changes. |
| Observation / alert | `CALIBRATION_STATUS` notice is emitted whenever an `extendedSystems.calibration` seam exists (`machinery-system.ts:334-353`); `get_machinery_status` reports `calibrationDays` (`machinery.ts:288`). |
| Ledger / NAV settlement | No-kind branch posts **nothing**. NAV rises because `scoreFarmRun` sums `machine.resaleValueCents` (`scoring.ts:461-464`), which `withRecomputedResale` recomputes from the higher condition. |
| Source symbols | `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`, `#calibrationFuelUpliftPct`; `machinery-logistics.ts#calibrateToolEntry`; `machinery-system.ts#applyCalibrationConsequences`; `machinery.ts#withRecomputedResale`; `scoring.ts#scoreFarmRun`; `dispatcher.ts#idempotencyKey`. |

## Gate assessment

- **Exposed / Reachable** — pass (the tool is callable in all interactive phases from the opening state).
- **Executed** — pass (handlers mutate state).
- **Effective** — partial: genuine kind-based debits are live, but the no-kind branch changes NAV-relevant condition with no cost or gate — MW-25-01.
- **Observable and recoverable** — partial: status and notices exist, but no alert discloses the repeated condition increment.
- **Settled and durable** — fails economically: each call posts no offsetting cash and the inflated value survives the next tick and scoring.
- **Repeatable and economical** — fails: the exploit is repeatable across rounds/days.

**Evidence class: source-verified.** Whether a provider actually issues many such calls was **not probed**.
