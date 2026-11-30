# Gate 07 — recoverable-at-real-cost

Recoverable at real cost — treatment, cleanup, repair, drying, disposal, replacement and mitigation are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Reconfigure, clean, unload, repair/shop + parts, custom harvest, dry/aerate, dispose, replace | `src/farmbench/engine/shop.ts#openRepairJob`; `#completeRepairJob`; `#orderParts` |
| Registration/availability predicate | Repair requires shop capacity + parts delay; drying requires dryer capacity | capacity predicates |
| Handler | `repairMachine` with quote/downtime/parts-delay; drying/disposal bounded per lot | `src/farmbench/engine/machinery.ts#repairMachine`; `#repairQuoteCents`; `#repairDowntimeDays`; `#repairPartsDelayDays` |
| Engine mutation | Once-only bounded effects; residual quality/history preserved | bounded recovery |
| Scheduler/Night caller | Downtime pauses harvest; parts delay spans ticks | scheduler pause |
| Persisted state | Post-recovery condition reflects repair without erasing use history | history-preserving state |
| Observation/alert | Repair ETA/parts/dryer observations | recovery alerts |
| Recovery action | Duplicate repair/unload/cleanout/drying guarded by completion flags and deterministic ids | idempotent recovery |
| Buyer/disposal gate | Recovered lots/equipment still carry residual history to valuation | residual-truth gate |
| Ledger/NAV settlement | Fuel/labor/parts/cash/downtime post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
