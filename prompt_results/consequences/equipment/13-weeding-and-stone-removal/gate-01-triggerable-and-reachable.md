# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` (weed, stone_pick), `activate_work_order`, `configure_machine`, `calibrate_equipment`, `clean_implement`, `repair_machine`, `buy_machine`, `scout_field` |
| Registration/availability predicate | machinery/field_work domains; `machineCapabilityVerdict` requires the bound implement's `weed`/`stone_pick` capability and hp |
| Handler | `tools/registry/scheduler.ts#schedulerToolEntries`; `machinery-logistics.ts#calibrateToolEntry` |
| Engine mutation | `crop-operations.ts#applyFieldOperationCompletion` (weed, stone branches); `application-constraints.ts#mechanicalSeedbankAfter`, `#weedPassTimingOutcome`, `#resistanceStampAfterPass`; `soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; agronomy Night |
| Persisted state | `field.stoneLoad`, `weedSeedbank`, `sprayResistance`, `compaction`, implement condition/hours/fouling |
| Observation/alert | `weedManagementAlerts`, scouting history, `get_machinery_status` |
| Recovery action | pick/pass again, `pestTreatmentChargeCents`, calibration (not applicable), repair |
| Buyer/disposal gate | stone bruise dockage at harvest; weed pressure into lots |
| Ledger/NAV settlement | pass cost (fuel/wear/labour), treatment charge |
| Exact source symbol | `crop-operations.ts#applyFieldOperationCompletion`; `application-constraints.ts#weedToolDecision` |
| Evidence class | source-verified |

**Verdict: PASS** for work reachability after purchase; calibration is not reachable (F-13-01).
