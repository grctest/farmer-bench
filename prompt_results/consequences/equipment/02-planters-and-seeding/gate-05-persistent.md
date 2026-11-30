# Gate 5 — Persistent (planters and seeding)

Wear, hours, calibration, seed debt, compaction, failed stands and crop-year history survive their documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Lay-up stamps year-scoped; sprayer drain seam shares the pattern | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up; `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp` |
| Registration/availability | Laid-up gate blocks dispatch for stamped year | `src/farmbench/tools/registry/machinery-logistics.ts` availability predicate (`laidUp`, `layUpYearIndex`) |
| Handler | No silent reset in Night calibration/fire/spill settlement | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Wear/hours accumulate monotonically | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Ready repairs complete on tick; out-of-service persists until then | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (local) |
| Persisted state | Seed-lot contamination and failed-stand history persist on the lot/record | `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Observation/alert | Calibration overdue re-derives from ordinals each season | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` |
| Recovery action | Shop jobs persist parts/bay state across ticks | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#maintenanceDue` |
| Buyer/disposal gate | Exit gate reads persisted lot truth regardless of season | `src/farmbench/engine/crop-completion.ts#seedLotExitGate` |
| Ledger/NAV settlement | Liabilities/receivables/NAV survive snapshots and replay | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Holds.
Evidence class: source-verified.
