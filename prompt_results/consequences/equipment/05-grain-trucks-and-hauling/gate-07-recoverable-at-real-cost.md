# Gate 7 — Recoverable at real cost

| Field | Value |
|---|---|
| Public tool/action | split load, clean trailer, `repair_machine`, `schedule_maintenance`, `refuel`, second truck, custom haul |
| Engine symbols | `[[src/farmbench/engine/machinery.ts#applyIdempotentRepair]]`, trailer cleanout handler |
| Ledger | cleanout/repair/fuel debits once |
| Evidence class | source-verified (repair idempotency) / partially verified (cleanout) |

Assessment: repair and fuel recovery are the shared machinery paths (once-keyed).
Trailer cleanout is the named recovery for a carryover block. I did not verify the
cleanout fee is charged exactly once.
