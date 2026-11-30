# Gate 05 — Persistent

Wear, lot moisture and grade, combustion and rot loss, cover failure, weed escape, and feed debt survive documented tick, phase, and crop-year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Service, calibration, lay-up, and repair stamps persist on machines | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Registration/availability predicate | Calibration overdue and service-overdue read persisted stamps | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Handler | Night machinery pass carries wear, fuel, cold exposure, and lay-up forward | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Wither, heating, and rot deduct persisted kg; grades regrade in place | `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | Tick runner preserves lots, storage, debt, and cover legacy across years | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Machine hours/condition, lot moisture/grade, storage stamps, receivables | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` |
| Observation/alert | Next-season alerts recompute from carried wear, grade, and cover state | `src/farmbench/engine/forage.ts#forageAlerts` |
| Recovery action | Cold-exposure loss and lay-up readiness gate next-season capacity | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |
| Buyer/disposal gate | Blocked lots stay blocked across rollover; no silent regrade | `src/farmbench/engine/forage.ts#isForageBaleBlockedResult` |
| Ledger/NAV settlement | Liabilities, receivables, and NAV survive snapshots and replay | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
