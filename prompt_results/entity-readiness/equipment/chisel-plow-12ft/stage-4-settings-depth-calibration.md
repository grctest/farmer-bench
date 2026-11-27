# Stage 4 — Settings, depth and calibration

**Verdict: Not functional.** No validated working depth or pass count exists for a till pass, and no tillage/depth-gauge calibration kind is published. The only live till-relevant calibration is the tyre fuel uplift (8%), which is applied to the bound power unit. The no-kind `calibrate_equipment` branch is a free repeatable condition/NAV mint (CP12-001).

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `CALIBRATION_KINDS` = planter/sprayer/combine/tyres; intervals 365/180/365/365 d | `calibration.ts#CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` | source-verified | Exposed | Pass (as published) |
| No depth-gauge/tillage calibration kind | `calibration.ts:35-40` | source-verified | Effective | **Fail (CP12-004)** |
| `applyCalibrationConsequences` live in the tick | `machinery-system.ts:297`, `#applyCalibrationConsequences:620-...` | source-verified | Executed | Pass (no till branch) |
| Tyre calibration (8% fuel) reaches till work | `calibration.ts#SOFT_TYRE_FUEL_UPLIFT_PCT:187`, `#tyreFuelUpliftPct:248`; `machinery-system.ts#regimeFuelUplift:473-478` | source-verified | Effective | Pass (power unit) |
| `calibrate_equipment` stamps `calibrationDays[kind]` + worker-hours | `machinery-logistics.ts#calibrateToolEntry:41-177` (kind path `:143-175`) | source-verified | Executed | Pass |
| No-kind `calibrate_equipment` = free +1 condition/resale | `machinery-logistics.ts:64-74`; `machinery.ts#withRecomputedResale:286` | source-verified | Settled | **Fail (CP12-001)** |
| Validated working depth / pass count consumed by completion | `crop-operations.ts#applyFieldOperationCompletion:1000-1181` | source-verified | Executed | **Fail (CP12-004)** |
| Deeper pass changes residue/compaction | `crop-operations.ts:1095-1168`; `tillage-policy.ts:23-60` | source-verified | Effective | **Fail (CP12-004)** |
| Header annotation accurate | `calibration.ts:2` | source-verified | Document | **Fail (CP12-016)** |

## Full trace

- **Public tool/action + schema.** `calibrate_equipment` (`domain: machinery`, `action: calibrate`, `phase: M/A/E`, `order: 69`, `machinery-logistics.ts:41-49`), generated schema admits `machineId`, `kind`, `workerId`, `hours` equivalents (`input-schema-fallbacks.json` key `calibrate_equipment`); `configure_machine` admits `implementWeightKg`, `tyrePressureKpa`, `ballastKg`. No till-depth or pass-count argument exists on any tool.
- **Registration/availability predicate.** `calibrateToolEntry` and `configureMachineToolEntry` spread into `machineryToolEntries` (`machinery.ts:841,679`); one registry entry each; phase M/A/E; machinery dry-run domain.
- **Dispatcher path.** `invokeTool` → `validateToolArgs` → `normalizeToolArgKeys`; repeated no-kind calls are not deduplicated except within the same round/callId (`dispatcher.ts:775-793`).
- **Handler.** `calibrate_equipment` rejects unknown kinds (`:76-90`), charges hired worker hours through `updateWorkerDay` (`:95-142`), stamps `calibrationDays[kind]` and returns next-due day (`:143-175`); the no-kind branch calls `withRecomputedResale(condition + 1)` with no posting (`:64-74`).
- **Engine mutation.** `calibrationOverdue` (`calibration.ts:202-230`) decides debits against the ordinal; `regimeFuelUplift` (`machinery-system.ts:465-490`) folds tyre/planter/sprayer/combine debits and configured weight into burn; `applyCalibrationConsequences` (`:620-...`) posts sprayer over-application and planter emergence notices but has no till consequence.
- **Scheduler/Night caller.** `createMachinerySystem` calls `applyCalibrationConsequences` every tick (`:297`) and `runScheduledMaintenance` at Night (`:301-303`); `calibrationFuelUpliftPct` is consumed on every progressed order (`:473`).
- **Persisted state + invariants.** `machine.calibrationDays`, `machine.configure.{implementWeightKg,tyrePressureKpa,ballastKg}`, `machine.condition`, `resaleValueCents`; no depth/pass field on `WorkOrderState` (`scheduler/work-orders.ts#WorkOrderEffectData`).
- **Observation/alert.** `get_machinery_status` exposes `calibrationDays` and `hoursUntilService` (`machinery.ts:288,245-246`); alerts cite `refuel`/`lay_up_machine` but none advertises a depth or tillage calibration action.
- **Ledger/NAV settlement.** Kind-based calibration posts no cash (worker pay only) and changes future fuel waste; the no-kind branch changes NAV directly without any ledger entry (CP12-001).
- **Evidence class:** source-verified; runtime not re-probed.

## Gaps carried forward
CP12-001 (Critical), CP12-004 (High), CP12-016 (Low). See `findings-and-fixes.md`.
