# Gate 7 — Recoverable at real cost (tractors and drawbar implements)

Service, calibration, repair, parts, cleanup, replacement and hire are reachable, bounded and charged once; repair does not erase history or restore full value free.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Repair entries reachable via registry; shop jobs manage parts/bays | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/engine/shop.ts#openRepairJob` |
| Registration/availability | Repair completion gated on parts delay and downtime days | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays` |
| Handler | Repair nets condition gain against cost (no free full restore) | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents` |
| Engine mutation | Fire cleanup settles 4,500c once per fire plus repair cents | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`, `#machineFireRecoveryQuoteCents`, `#MACHINE_FIRE_CLEANUP_COST_CENTS` |
| Scheduler/Night caller | Ready repairs complete on Night tick; no double-heal | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (local) |
| Persisted state | Spill cleanup transitions state with idempotent clean | `src/farmbench/engine/machinery.ts#cleanMachineSpill`, `#machineSpillCleanupQuoteCents` |
| Observation/alert | Dealer quote path bounds emergency repair alternative | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` |
| Recovery action | Paid cleanout clears fouling refusal; calibration clears overdue uplift | `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`, `#calibrateToolEntry` |
| Buyer/disposal gate | Draw-up from lay-up returns capacity without second storage charge | `src/farmbench/tools/registry/machinery-logistics.ts` draw-from-layup entry |
| Ledger/NAV settlement | Each recovery posts once through ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially holds — paid recovery is wired and once-only, but part-specific structural repair (drawbar/shank/hydraulic) shares the generic condition path (see F-T6).
Evidence class: source-verified.
