# Gate 7 — Recoverable at real cost

| Field | Value |
|---|---|
| Public tool/action | `configure_machine`, `repair_machine`, `schedule_maintenance`, `unload_grain`, drying |
| Engine symbols | `[[src/farmbench/engine/machinery.ts#applyIdempotentRepair]]`, `[[src/farmbench/engine/shop.ts#completeRepairJob]]`, `[[src/farmbench/engine/drying.ts#effectiveGradeForLot]]` |
| Ledger | repair/service/drying debits |
| Evidence class | source-verified |

Assessment: reconfigure and repair are reachable and once-keyed. The same
service full-heal caveat as audit 01 applies (`machinery-system.ts:2683-2689`).
