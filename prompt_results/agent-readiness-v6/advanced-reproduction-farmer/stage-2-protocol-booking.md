# Stage 2 — Protocol booking

Public tool: `schedule_sync_protocol`. Evidence class: **source-verified**
only.

## Verdict

**Partially functional.**

- `SYNC_PROTOCOLS` publishes `ovsynch` (10 d, 32,000 c, 1.05), `presynch`
  (14 d, 26,000 c, 1.0) and `co_synch` (7 d, 38,000 c, 1.1).
- `scheduleSyncProtocol` requires a breedable herd (cow/ewe), open status, age
  ≥ 450/240 days, condition ≥ 2.5, no unfinished protocol, and cash ≥ cost; pays
  `veterinary`/`cash` through `postLedgerEntry`; writes a bounded protocol record.
- **Defect:** the tool description and `lat.md` spell the third protocol
  `cosynch` while `SYNC_PROTOCOLS`/`isSyncProtocolId` accept only `co_synch`;
  an agent following the description gets `UNKNOWN_PRODUCT`. No tool publishes
  the protocol catalogue (ids, intervals, costs, efficacy) (AR-01).
- `BREEDING_NOT_READY` carries no reason, so an animal rejected for age or
  condition cannot be diagnosed (AR-05).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — registration & phase | Pass | `advancedReproductionToolEntries` order 94.9, `domain:'livestock'`, `phase:'M/A/E'` | source-verified |
| Exposed — schema `protocol_id`/`protocolId` | Pass | `TOOL_ARG_KEYS_BY_NAME['schedule_sync_protocol']` includes both; `isSyncProtocolId` handler read | source-verified |
| Exposed — protocol id contract | **Fail** | `SYNC_PROTOCOLS` key is `co_synch`; description says `cosynch`; `isSyncProtocolId` uses `Object.hasOwn` → `cosynch` returns `UNKNOWN_PRODUCT` | source-verified |
| Reachable — breedable/open/age/condition | Pass | `scheduleSyncProtocol` → `breedable`, `isBreedingReady`, `breedingReady` | source-verified |
| Reachable — one incomplete protocol | Pass | `protocols.some(entry => !entry.completed)` → `PRECONDITION_FAILED` | source-verified |
| Reachable — cash | Pass | `state.finance.cashCents < profile.costCents` → `INSUFFICIENT_FUNDS` | source-verified |
| Executed — bounded record | Pass | pruning to `FOUNDATION_BOUNDS.maxSyncProtocols` (8) before append; unique `SYNC-<herd>-Y<year>-<n>` id | source-verified |
| Executed — AI-date rollover | Pass | `aiOrdinal = ordinal(startedDay) + daysToAi`; `aiYearIndex = floor((aiOrdinal-1)/365)`; `aiDay = aiOrdinal - aiYearIndex*365` | source-verified |
| Settled — ledger + cash | Pass | `pay()` posts debit `veterinary` / credit `cash` via `postLedgerEntry`, refreshes `finance.cashCents` | source-verified |
| Effective — interval used | Pass | recorded `aiDay`/`aiYearIndex` consumed by `advanceReproductionNight` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool | `schedule_sync_protocol` (`herd_id`/`herdId`, `protocol_id`/`protocolId`) |
| Exact schema | closed provider schema; `protocol_id`/`protocolId` present; **no `required`**; admits unrelated migration keys (AR-07) |
| Registered | `advancedReproductionToolEntries`; `LIVESTOCK_ONLY_TOOLS`; phase `M/A/E` |
| Handler | `schedule_sync_protocol` in `tools/registry/advanced-reproduction.ts` |
| Engine | `engine/advanced-reproduction.ts#scheduleSyncProtocol`, `#SYNC_PROTOCOLS`, `#isSyncProtocolId`, `#breedable`, `#isBreedingReady` |
| Engine mutation | appends `SyncProtocolRecord{id, protocolId, startedYearIndex, startedDay, aiYearIndex, aiDay, completed:false, succeeded:false}`; deducts cost |
| Scheduler/Night caller | none (Night resolver is stage 3) |
| Persisted state | `herd.advancedReproduction.protocols`; `finance.cashCents`; `ledger` |
| Observation/alert | `advancedReproductionAlerts` (stage 5) |
| Ledger/NAV | `veterinary` debit, `cash` credit; balanced |
| Source symbols | `SYNC_PROTOCOLS`, `scheduleSyncProtocol`, `isSyncProtocolId`, `REPRODUCTION_ID_ARG_KEYS` (`input-schema-fallbacks.ts`), `TOOL_ARG_ALIASES` (`registry-types.ts`) |

## Resolved / re-checked

- Later remediation fixes `co_synch` id acceptance and cash guard.
- Recent source adds protocol-history pruning, so the "8-protocol lifetime cap"
  is **no longer reproducible**: `scheduleSyncProtocol` drops the oldest
  completed records when `protocols.length >= maxSyncProtocols`.
- `protocolId` admission is verified present; AR-01/AR-02 are not reproducible
  as alias defects.

