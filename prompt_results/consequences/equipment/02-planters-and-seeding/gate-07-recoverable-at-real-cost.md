# Gate 7 — Recoverable at real cost (planters and seeding)

Calibration, cleaning, repair, parts, reseed/replant and replacement are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Recalibration and cleanout are public paid tools | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry` |
| Registration/availability | Repair gated on parts delay and downtime days | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays` |
| Handler | Repair nets gain against cost | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents` |
| Engine mutation | Fire cleanup settles once per fire plus repair cents | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`, `#MACHINE_FIRE_CLEANUP_COST_CENTS` |
| Scheduler/Night caller | Ready repairs complete on Night tick without double-heal | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (local) |
| Persisted state | Spill clean transitions state idempotently | `src/farmbench/engine/machinery.ts#cleanMachineSpill`, `#machineSpillCleanupQuoteCents` |
| Observation/alert | Dealer quote bounds the emergency alternative | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` |
| Recovery action | Replant is a bounded paid recovery, not a free reset | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `#FINAL_PLANTING_VOID_FACTOR` |
| Buyer/disposal gate | Lay-up/draw returns capacity without second storage charge | `src/farmbench/tools/registry/machinery-logistics.ts` lay-up/draw entries |
| Ledger/NAV settlement | Each recovery posts once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially holds — paid recovery is wired and once-only, but potato seed-piece bruising/rot has no quality-specific recovery pricing (see F-P7).
Evidence class: source-verified.
