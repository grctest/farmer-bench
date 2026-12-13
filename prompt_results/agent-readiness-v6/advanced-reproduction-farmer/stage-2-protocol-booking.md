# Stage 2 - Protocol booking

Does `schedule_sync_protocol` expose exactly `ovsynch`, `presynch` and `co_synch`, with herd/protocol schema parity, one incomplete protocol per herd, cost, interval and cash posting?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration | Handler | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `schedule_sync_protocol` with `herdId/herd_id`, `protocolId/protocol_id` | `advancedReproductionToolEntries` order 94.9, domain `livestock`, phase `M/A/E` | inline | - | - | - | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified |
| Protocol ids | `isSyncProtocolId` -> `SYNC_PROTOCOLS` keys `ovsynch`, `presynch`, `co_synch` | - | - | - | - | - | `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS`, `#isSyncProtocolId` | source-verified |
| Prices/intervals | - | - | - | ovsynch 10 d / 32,000 c / 1.05; presynch 14 d / 26,000 c / 1.0; co_synch 7 d / 38,000 c / 1.1 | - | - | same | source-verified |
| Reachability | herd must exist, be breedable, breeding-ready (age/condition/open), have cash | - | - | `isBreedingReady` uses `BREEDING_WINDOWS` + `breedingReady` | - | `INSUFFICIENT_FUNDS` gate | `src/farmbench/engine/advanced-reproduction.ts#isBreedingReady`, `src/farmbench/engine/livestock-breeding.ts#breedingReady` | source-verified |
| One incomplete protocol | - | - | - | `protocols.some(entry => !entry.completed)` -> `PRECONDITION_FAILED` | - | - | `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` | source-verified |
| Record cap | - | - | - | `protocols.length >= FOUNDATION_BOUNDS.maxSyncProtocols` (8) -> `RECORD_CAP_EXCEEDED` | - | - | same, `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` | source-verified |
| Cash posting | - | - | - | `pay` posts `veterinary` debit / `cash` credit | - | balanced via `postLedgerEntry` | `src/farmbench/engine/advanced-reproduction.ts` (private `pay`) | source-verified |
| AI date | - | - | - | `aiOrdinal = monthDayToOrdinal(start) + daysToAi`; `aiYearIndex = floor((aiOrdinal-1)/365)`; `aiDay = aiOrdinal - aiYearIndex*365` | `SyncProtocolRecord` | - | same | source-verified |
| Invariants | - | - | - | protocols <= 8, valid protocol id, days 1..365 | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | - | same | source-verified |

## Findings

- **F2 (Medium): the 8-record cap is a lifetime cap.** Completed protocols are never pruned (`scheduleSyncProtocol` appends; no other code removes records), but the cap and the invariant count every record. After eight lifetime protocols a herd can never book another, even though all eight are completed. Fix: prune completed protocols beyond the most recent (or count only `!completed`) in `scheduleSyncProtocol`, and relax `assertExpansionState` to the same rule.
- Correct: exactly three protocol ids; a second unfinished protocol is refused; cost is engine-owned and posted double-entry; the AI date rolls over the year boundary (`aiYearIndex` derived from the ordinal).
- Prior **AR-02** (aiDay clamped to day 365) is **not reproducible** at this owner: `aiYearIndex`/`aiDay` roll over correctly (documented as F7). The remaining clamp is in `transferEmbryo` (F6).
