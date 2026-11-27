# Stage 4 — Settings and calibration (best and worst)

This stage covers `calibrate_equipment`, `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`, `configure_machine` stamping the chosen implement, and whether overdue calibration changes persisted outcomes. Verdict: **partially functional** — calibration clocks and the sprayer/tyre/fuel consequences are live; the planter error helpers are notice-only (F03) and switch-time claims are cosmetic (F04).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| Four calibration kinds with published intervals | planter 365, sprayer 180, combine 365, tyres 365 days | `engine/calibration.ts:35-63` | source-verified | Exposed | Pass |
| `calibrate_equipment` resets the clock and consumes worker hours | stamps ordinal on `machine.calibrationDays[kind]`; `CALIBRATION_WORKER_HOURS` via `updateWorkerDay` | `tools/registry/machinery-logistics.ts:41-179`; `engine/calibration.ts:46-53` | source-verified | Executed | Pass |
| Never-calibrated or overdue treated as debit | `calibrationOverdue` returns true on missing/expired ordinal | `engine/calibration.ts:202-230` | source-verified | Reachable | Pass |
| Overdue sprayer changes persisted cash | `SPRAYER_UNCALIBRATED` debits crop_protection/cash via `applyEffects` | `engine/machinery-system.ts:645-688` | source-verified | Effective | Pass |
| Overdue tyres raise fuel burn | `calibrationFuelUpliftPct` in `regimeFuelUplift` | `engine/machinery-system.ts:464-490`; `engine/calibration.ts:257-269` | source-verified | Effective | Pass |
| Overdue planter changes persisted outcome | `planterSeedErrorPct`/`unevenEmergencePenaltyPct` used only in notice text | `engine/machinery-system.ts:690-701` | source-verified | Effective | **Fail — F03** |
| `configure_machine` records implement, not caller label | catalog-resolved `attachmentEquipmentId` stamped | `tools/registry/machinery-configure.ts:59-88,315-334` | source-verified | Effective | Pass |
| Ballast/tyre pressure/weight stamped and drive fuel/compaction | bounded validation then `configure.*` | `machinery-configure.ts:247-334`; `engine/machinery-system.ts:481-488` | source-verified | Effective | Pass |

## Full trace

**Public tool/action and exact schema.** `calibrate_equipment` (machinery/calibrate, `M/A/E`) closed keys `machineId`/`machine_id`, `kind`, `workerId`/`worker_id` (`input-schema-fallbacks.json#calibrate_equipment`; `tools/registry/machinery-logistics.ts:41-49`). `configure_machine` (stage 2) accepts `tyrePressureKpa`, `ballastKg`, `implementWeightKg`, `options`. `CALIBRATION_KINDS` is `planter|sprayer|combine|tyres` (`engine/calibration.ts:35-43`).

**Registration/availability predicate.** `calibrateToolEntry` is imported once into `machineryToolEntries` (`registry/machinery.ts:72-77,841`); no domain prerequisite, so available in interactive phases on any farm that owns a machine. Dispatcher enforces phase/schema (`dispatcher.ts:1014-1179`).

**Handler and engine mutation.** With a `kind`, the handler validates the kind, optionally charges a named worker's fatigue/pay through `updateWorkerDay`, then stamps `calibrationDays[kind] = dayOrdinal(yearIndex, day)` and returns the next due ordinal computed from `CALIBRATION_INTERVAL_DAYS` (`machinery-logistics.ts:76-176`). Without a kind it applies a legacy +1 condition via `withRecomputedResale` (`:64-75`) — a separate, weaker path. `configure_machine` stamps `configure.tyrePressureKpa`/`ballastKg`/`implementWeightKg` (`machinery-configure.ts:280-334`).

**Scheduler/Night caller.** `createMachinerySystem` calls `applyCalibrationConsequences` every tick (`machinery-system.ts:297`), which reads overdue flags via `calibrationOverdue` against the current `dayOrdinal`; `regimeFuelUplift` folds overdue debits plus configured weight into the machine's burn (`:464-490`). `applyCombineLoss` uses `calibrationOverdue('combine')` to decide whether a harvested lot loses base rotor loss (`:736-824`).

**Persisted state and invariants.** `MachineState.calibrationDays` and `MachineState.configure` are declared in `state/land-state.ts:43-46,65-70`; all writes persist to state. Invariants bound non-negative machine values but do not verify calibration freshness (F03 consequence is behavioral, not structural).

**Observation/alert.** `NOTICE-PLANTER-CALIBRATION`, `NOTICE-SPRAYER_UNCALIBRATED`, `NOTICE-TYRE-CALIBRATION`, `NOTICE-CALIBRATION_STATUS` are emitted (`machinery-system.ts:679-713,334-353`); messages include the published error percentages. None are mapped to an enabling tool in `observe-alerts.ts:1495-1520` (F07). `get_machinery_status` reports `calibrationDays` (`registry/machinery.ts:288`).

**Ledger/NAV settlement.** The sprayer branch posts a balanced `crop_protection` debit / `cash` credit for wasted chemical (`machinery-system.ts:660-677`); tyre/planter fuel uplifts settle through the shared fuel posting (`engine/scheduler/index.ts:1211-1246`). The planter branch posts nothing (F03). No caller supplies calibration prices or error rates.

**Exact source symbols.** `engine/calibration.ts#CALIBRATION_KINDS#CALIBRATION_INTERVAL_DAYS#calibrationOverdue#planterSeedErrorPct#overlapWastePct#unevenEmergencePenaltyPct`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `engine/machinery-system.ts#applyCalibrationConsequences#regimeFuelUplift#applyCombineLoss`.

**Evidence class.** All source-verified; no runtime probe. The `// @intentional-unwired` comment at `calibration.ts:2` is historical/stale (F09).

## Stage verdict

**Partially functional.** The calibration clock, sprayer cash consequence, tyre/combine fuel and quality effects, and implement stamping are wired. The planter debit remains advisory-only.
