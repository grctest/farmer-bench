# Stage 4 — Receipt id

Requirement: `elevatorSettlementTicketId` must be state-derived so a replayed ticket is refused.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `elevatorSettlementTicketId` (`src/farmbench/engine/elevator.ts:1252-1272`); `persistElevatorSettlement` (`elevator.ts:1274-1292`) | source-verified |
| Reachable | Settlement tool (`src/farmbench/tools/registry/logistics.ts:1376-1428, 1968-1975`) | source-verified |
| Executed | Id built from lot, year, day and work order (`logistics.ts:1399-1408`) | source-verified |
| Effective | Same-day retry is refused with `ALREADY_SETTLED` before the lot lookup (`logistics.ts:1413-1429`) | source-verified |
| Effective (gap) | The day is part of the id, so a later-day replay derives a different id and is not matched as a replay | source-verified |
| Observable | `ALREADY_SETTLED` returns the existing ticket id (`logistics.ts:1420-1428`) | source-verified |
| Settled/durable | Settlement records are persisted and checked by `ticketId` (`elevator.ts:1274-1292`) | source-verified |
| Repeatable/economical | A consumed lot returns `UNKNOWN_LOT`, so no second cash is posted | source-verified |

## Trace

The ticket id is `SETTLE-<workOrder>-<year>-<day>-<lot>` derived from persisted state, never a caller string (`elevator.ts:1245-1272`). The settlement handler recomputes it, then checks both the derived id and any echoed caller `ticketId` against persisted settlements (`logistics.ts:1397-1418`). The cash amount is reconciled against the ledger before persistence (`logistics.ts:1948-1975`). Because the id embeds the day, a retry on a later day is not recognized as the same ticket; it is caught only because `sellSpotLot` consumes the lot (`logistics.ts:1868-1879`), yielding `UNKNOWN_LOT`. There is no double credit in the traced path, but the stated "replayed ticket is refused" guarantee depends on lot consumption rather than on the receipt id.

Finding: **L1** in [findings-and-fixes.md](findings-and-fixes.md).
