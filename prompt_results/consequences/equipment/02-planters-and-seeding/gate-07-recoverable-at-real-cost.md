# Gate 7 — Recoverable at real cost (planters/seeding)

Recalibration, repair, parts, reseed/replant and replacement are reachable, bounded and charged once; no recovery restores full value for free.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `calibrate_equipment kind=planter`, `repair_machine`, `manage_shop`, reseed/replant orders, custom planting, replacement purchase | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | Parts stock vs `repairPartsDelayDays` lead (peak-season aware); bays via `openRepairJob`; downtime via `repairDowntimeDays` | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` |
| Handler | `repairMachine` bounds gain (`repairValueGainCents`) and nets NAV (`repairNetNavCents`); recalibration clears future debits only | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents` |
| Engine mutation | Replant writes a new stand at full second cost; the failed stand is never refunded and never double-counted | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Scheduler/Night caller | `autoResumeDecision` + `completeReadyRepairs` resume paused planting once; retries cannot double-heal/charge | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Residual wear, calibration history and failed-stand record survive recovery | `src/farmbench/engine/machinery.ts#repairMachine` |
| Observation/alert | Job-state and replant alerts track cost, parts, downtime and the bounded outcome | `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob` |
| Recovery action | Winterize + lay-up then thaw/readiness returns valid spring capacity with no phantom slot | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Buyer/disposal gate | Post-repair/reseed value prices the recovered (not new) state with history intact | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Seed (twice for replant), fuel, labour, parts and downtime post once each; reflection/replay guards hold | `src/farmbench/engine/shop.ts#completeRepairJob`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — contaminated seed has no cleaning/replacement-remediation path that clears a
persisted flag (no flag exists, F-P1); meter/box fouling has no paid cleaning action
(F-P3); fire/spill have no remediation at all (F-P2). That damage is unrecoverable
rather than recoverable-at-cost.

Verdict: **Partially functional**

Evidence class: source-verified
