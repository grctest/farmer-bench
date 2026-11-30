# Gate 7 — Recoverable at real cost (sprayers and application)

Calibration, cleanout, legal rinsate disposal, repair, mitigation and disposal are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Calibrate, clean, rinsate-dispose, notify, inventory via hygiene entries | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` |
| Registration/availability | Repair gated on parts delay and downtime days | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays` |
| Handler | Cleanout transitions residue state with bounded effect | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` |
| Engine mutation | Legal disposal posts fee plus waste liability once | `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Scheduler/Night caller | Ready repairs complete on Night tick without double-heal | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (local) |
| Persisted state | Repair nets gain against cost; history preserved | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents` |
| Observation/alert | Dealer quote bounds emergency alternative | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` |
| Recovery action | Lay-up drains tank and segregates chemical for the year | `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp`, lay-up `sprayerLayUp` stamp |
| Buyer/disposal gate | Fire cleanup settles once per fire plus repair cents | `src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup`, `#MACHINE_FIRE_CLEANUP_COST_CENTS` |
| Ledger/NAV settlement | Each recovery posts once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Holds.
Evidence class: source-verified.
