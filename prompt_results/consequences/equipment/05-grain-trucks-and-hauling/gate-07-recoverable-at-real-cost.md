# Gate 07 — recoverable-at-real-cost

Recoverable at real cost — treatment, cleanup, repair, drying, disposal, replacement and mitigation are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Split loads, thaw wait, repair/refuel/clean, rebook, second truck, custom haul, dry/dispose, replace | recovery tool set |
| Registration/availability predicate | Recovery requires a serviceable truck slot or contractor capacity + CDL qualification | `operatorQualifiedForOperation` + slot model |
| Handler | `repairMachine` + shop parts; refuel against reserve; clean between lots; rebook destination | `src/farmbench/engine/machinery.ts#repairMachine`; `src/farmbench/engine/shop.ts#completeRepairJob` |
| Engine mutation | Bounded once-only effects; quality truth preserved | bounded recovery |
| Scheduler/Night caller | Downtime spans ticks; rebind pauses starving orders | scheduler pause/rebind |
| Persisted state | Post-recovery wear/use history retained | history-preserving state |
| Observation/alert | Repair ETA/parts, rebook confirmation, delivery reschedule | recovery alerts |
| Recovery action | Duplicate repair/refuel/cleanout/delivery guarded idempotent or fail-safe | idempotent recovery |
| Buyer/disposal gate | Recovered trucks/lots still carry residual history to valuation | residual-truth gate |
| Ledger/NAV settlement | Cash/labor/parts/downtime/lot changes post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
