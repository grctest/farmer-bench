# Stage 5 — Movement cap

Requirement: `HERD_MOVEMENT_CAP` must bound repeated certificates.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `HERD_MOVEMENT_CAP = 256` (`src/farmbench/engine/livestock-movements.ts:54`) | source-verified |
| Reachable | Movement recording (`livestock-movements.ts:162-176`); read pagination (`livestock-movements.ts:400-411`); evasion-marker scan (`:482`); cohort alias (`src/farmbench/engine/livestock-cohorts.ts:74`) | source-verified |
| Executed | Rows are sliced to the newest 256, then the earliest purchase row is re-prepended when the slice dropped it (`livestock-movements.ts:162-176`) | source-verified |
| Effective | **Partially.** The cap bounds *retained ledger rows*, not the number of certificates that may be issued | source-verified |
| Observable | High-water id is derived from retained rows (`livestock-movements.ts:64-72`) | source-verified |
| Settled/durable | Truncation is persisted | source-verified |
| Repeatable/economical | Re-issuing after truncation continues from the retained high-water id | source-verified |

## Trace

`HERD_MOVEMENT_CAP` is documented as a "raised movement-ledger cap with pagination" (`livestock-movements.ts:52-56`). Writes keep the newest rows and preserve the earliest purchase row, so the retained ledger can hold 257 rows (`livestock-movements.ts:162-176`), and reads page through them (`400-411`). `nextMovementId` derives the next id from the maximum retained sequence, never from the ledger length (`livestock-movements.ts:64-72`), so truncation cannot reuse an id. But nothing in the cap limits how many certificates an agent may issue; the oldest non-purchase audit rows are silently discarded once the cap is reached. The cap is an audit-retention bound, not an issuance bound.

Finding: **L2** in [findings-and-fixes.md](findings-and-fixes.md).
