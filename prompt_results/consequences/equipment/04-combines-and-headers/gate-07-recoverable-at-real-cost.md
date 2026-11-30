# Gate 7 — Recoverable at real cost (combines and headers)

Setup correction, cleaning, unload, repair, parts, custom harvest, drying/disposal and replacement are reachable, bounded and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Reconfigure, clean, unload and repair entries are public | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`, `#cleanImplementToolEntry` |
| Registration/availability | Repair gated on parts delay and downtime days | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays` |
| Handler | Repair nets gain against cost; downtime applied once | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents`, `src/farmbench/engine/harvest.ts#applyHarvestDowntime` |
| Engine mutation | Fire cleanup settles once per fire plus repair cents | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`, `#MACHINE_FIRE_CLEANUP_COST_CENTS` |
| Scheduler/Night caller | Ready repairs complete on Night tick without double-heal | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (local) |
| Persisted state | Spill clean transitions state idempotently | `src/farmbench/engine/machinery.ts#cleanMachineSpill`, `#machineSpillCleanupQuoteCents` |
| Observation/alert | Dealer quote bounds emergency alternative | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` |
| Recovery action | Lay-up/draw returns capacity without second storage charge | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up/draw entries |
| Buyer/disposal gate | Custom hire preserves window at quoted replacement cost | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` |
| Ledger/NAV settlement | Each recovery posts once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Holds.
Evidence class: source-verified.
