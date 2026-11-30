# Gate 07 — recoverable-at-real-cost

Recoverable at real cost — treatment, cleanup, repair, drying, disposal, replacement and mitigation are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_sprayer` clean/rinsate/notify/inventory; `calibrate_equipment`; `repair_machine`; shop jobs; lay-up | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `src/farmbench/engine/shop.ts#openRepairJob`; `#completeRepairJob` |
| Registration/availability predicate | Recovery requires a registered machine and serviceable shop capacity | `src/farmbench/engine/shop.ts#openRepairJob` |
| Handler | Cleanout clears residue/contamination; legal rinsate disposes with fee; repair restores condition with downtime | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `#disposeRinsate`; `src/farmbench/engine/machinery.ts#repairMachine` |
| Engine mutation | Bounded once-only effects: cost charged, history retained, no full-value restore | `src/farmbench/engine/machinery.ts#repairQuoteCents`; `#repairDowntimeDays` |
| Scheduler/Night caller | Downtime pauses paired tractor/sprayer capacity through the scheduler | scheduler pause path |
| Persisted state | Post-recovery state retains wear/use history and prior violations | condition/history persistence |
| Observation/alert | Repair ETA, parts delay and completion observations | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` |
| Recovery action | MISSING — free-recovery guard for duplicate clean/rinsate records is not a separately verified idempotency helper; duplicate-fee behavior relies on caller-level once-only records | MISSING — duplicate-rinsate idempotency helper |
| Buyer/disposal gate | Resale/collateral still reflects retained history after recovery | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Each recovery posts exactly one integer fee entry | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
