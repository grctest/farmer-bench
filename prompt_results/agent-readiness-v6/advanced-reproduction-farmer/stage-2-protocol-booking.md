# Stage 2 - Protocol booking

Does `schedule_sync_protocol` with exact IDs `ovsynch`, `presynch`, `co_synch` have schema parity, one incomplete protocol per herd, cost, interval and cash posting?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Registered (`src/farmbench/tools/registry/advanced-reproduction.ts:18-45`); protocol IDs are exactly `ovsynch`, `presynch`, `co_synch` (`src/farmbench/engine/advanced-reproduction.ts:52-71`). |
| Reachable | Pass | Requires a breedable, ready, open herd; refuses feedlot (`advanced-reproduction.ts:168-176`). |
| Executed | Pass | Handler reads `protocolId`/`protocol_id` and calls `scheduleSyncProtocol` (`tools/registry/advanced-reproduction.ts:30-39`). |
| Effective | Pass | Cost is posted to `veterinary`/`cash` and cash is re-derived (`engine/advanced-reproduction.ts:137-155,204-209`). |
| Observable/recoverable | Pass | Specific codes: `UNKNOWN_PRODUCT`, `UNKNOWN_HERD`, `WRONG_SPECIES`, `BREEDING_NOT_READY`, `RECORD_CAP_EXCEEDED`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS` (`:165-187`). |
| Settled/durable | Pass | Record persisted with AI year/day rollover (`:188-203`). |
| Repeatable | Partial | Completed records are never pruned, so after `FOUNDATION_BOUNDS.maxSyncProtocols` (8) lifetime bookings the herd is permanently refused (NEW-01). |

## Trace

- Public tool/action: `schedule_sync_protocol`.
- Exact schema: `herdId`/`herd_id`, `protocolId`/`protocol_id` (schema admission re-verified: `input-schema-fallbacks.ts:253-266` merges `protocolId`/`protocol_id` for this tool).
- Registration/availability: `advancedReproductionToolEntries`.
- Handler: invoke -> `scheduleSyncProtocol`.
- Engine mutation: `advancedReproduction.protocols`, ledger, cash.
- Scheduler/Night caller: resolution on Night.
- Persisted state/invariants: protocol record; `maxSyncProtocols`.
- Observation/alert: pending AI alert.
- Ledger/NAV: `veterinary` debit / `cash` credit.
- Source symbols: `#SYNC_PROTOCOLS`, `#scheduleSyncProtocol`.
- Evidence class: source-verified.

## Notes

AI day is computed with a proper year rollover (`aiOrdinal`, `aiYearIndex`, `aiDay`) and the invariant bounds `aiDay` to 1..365 (`src/farmbench/engine/state/invariants-extra.ts:616-617`). The prior AR-02 "aiDay clamped to 365" defect is not present at this symbol in current source; the remaining clamp is in the embryo-transfer forecast row (AR-02 residual, Low).
