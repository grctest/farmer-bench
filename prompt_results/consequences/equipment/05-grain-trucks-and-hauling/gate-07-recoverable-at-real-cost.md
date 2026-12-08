# Gate 7 — Recoverable at real cost

| Field | Value |
|---|---|
| Public tool/action | split load, clean trailer, `repair_machine`, `schedule_maintenance`, `refuel`, second truck, custom haul |
| Engine symbols | `[[src/farmbench/engine/machinery.ts#applyIdempotentRepair]]`, trailer cleanout handler |
| Ledger | cleanout/repair/fuel debits once |
| Evidence class | source-verified (repair idempotency) / partially verified (cleanout) |

Assessment: repair and fuel recovery are the shared machinery paths (once-keyed).
Trailer cleanout is the named recovery for a carryover block, but it is not a
registered tool (`clean_trailer_bed` exists only as a constant,
`crop-haul.ts:41`) and `recordTrailerBedCleanout` has no caller; the engine
helper itself is once-keyed (`crop-haul.ts:252`), yet unreachable. Recovery for a
carryover block is therefore not actually available.
