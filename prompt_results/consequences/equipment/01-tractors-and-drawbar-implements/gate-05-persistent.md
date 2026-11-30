# Gate 5 — Persistent (tractors and drawbar implements)

Condition, clocks, calibration, debt, compaction, residue and fuel-grade effects survive their documented ticks, phases and crop-year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Lay-up stamps are year-scoped and survive until next season | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up (`laidUp`, `layUpYearIndex`) |
| Registration/availability | Laid-up gate blocks dispatch for the stamped year | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up availability predicate |
| Handler | Cold-exposure loss reads lay-up and winter-diesel state | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`, `#coldStartFailureRisk` |
| Engine mutation | Wear/hours accumulate monotonically; no reset in Night path | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Scheduler/Night caller | Ready repairs complete on tick; out-of-service persists until then | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (local) |
| Persisted state | Compaction/deep-compaction/rooting-depth/residue/seedbank stamps persist | `FieldState` tillage stamps; `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor` reads them back |
| Observation/alert | Service/calibration overdue derive from persisted ordinals, not session flags | `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Recovery action | Shop jobs persist parts/bay state across ticks | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` |
| Buyer/disposal gate | Fuel-quality stamp persists on the machine until restamped | `src/farmbench/engine/machinery.ts#stampMachineFuelQuality` |
| Ledger/NAV settlement | Liabilities/receivables/NAV survive snapshots and replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
