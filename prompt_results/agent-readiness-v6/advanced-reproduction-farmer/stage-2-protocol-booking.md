# Stage 2 — Protocol booking

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `schedule_sync_protocol` with exact ids `ovsynch`, `presynch`, `co_synch` enforce schema parity, one incomplete protocol per herd, cost, interval and cash posting?

## Trace

| Element | Value |
|---|---|
| Public tool | `schedule_sync_protocol` (`advanced-reproduction.ts:21`) |
| Registration | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` |
| Engine | `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (line 158), `#SYNC_PROTOCOLS` (line 52: ovsynch 10 days/32,000c/1.05 efficacy, presynch, co_synch), `#isSyncProtocolId` |
| Gates | breedable species (`WRONG_SPECIES`, `FEEDLOT_NOT_BREEDABLE`), `breedingReady` (`BREEDING_NOT_READY`), cap (`RECORD_CAP_EXCEEDED`), one incomplete protocol (`PRECONDITION_FAILED`), cash (`INSUFFICIENT_FUNDS`) |
| Interval | `aiOrdinal = monthDayToOrdinal(start) + daysToAi`, rolled into `aiYearIndex`/`aiDay` |
| Record id | `SYNC-<herd>-Y<year>-<protocols.length + 1>` |
| Persisted state | `advancedReproduction.protocols`
| Ledger/NAV | protocol fee posts (veterinary/cash) at booking
| Invariant | `assertLivestock`, `assertExpansionState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable **partial**: the cap counts lifetime records (`FOUNDATION_BOUNDS.maxSyncProtocols = 8`), because completed entries are never pruned (AR-2).
