# Stage 2 — Protocol booking

**Stage verdict: Partially functional.** Booking is exposed, reachable, executed and settled correctly, but the 8-record cap counts terminal (completed) records and completed records are never pruned, so a herd can book at most eight protocols *in its lifetime* (ARF-M2). For a 365-day persona that cycles protocols, this is material agent friction and eventually a dead capability on the core herd.

## Public surface and exact schema

| Item | Value | Evidence class |
|---|---|---|
| Tool / action | `schedule_sync_protocol` / `schedule_sync_protocol`, order 94.9, domain `livestock`, phase `M/A/E` | source-verified |
| Exported provider schema (current introspection) | `action`, `donor_herd_id`, `dry_run`, `guardianHerdId`, `guardian_herd_id`, `herd_id`, `nightMove`, `protocol_id`, `rainNextTicks`, `recipient_herd_id`, `schedulePickup`, `verb` | source-verified (+ committed-artifact `docs/reference/tools/livestock-7.json`) |
| Handler key reads | `stringArgAny(input,'herdId','herd_id')`, `stringArgAny(input,'protocolId','protocol_id')` | source-verified |
| Alias path | `registry-types.ts#TOOL_ARG_ALIASES` (`protocol_id → protocolId` generated; `herd_id → herdId` explicit); `normalizeToolArgKeys` mirrors before handler | source-verified |
| Protocol IDs | `ovsynch` (10 days, 32,000¢, efficacy 1.05), `presynch` (14 days, 26,000¢, 1.0), `co_synch` (7 days, 38,000¢, 1.1) — `SYNC_PROTOCOLS` | source-verified |

**AR-01 re-check:** the canonical argument keys are admitted. `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.schedule_sync_protocol` uses `REPRODUCTION_ID_ARG_KEYS = ['protocolId','protocol_id','donorHerdId','recipientHerdId','recipient_id']` (244–256), `COMMON_TOOL_ARG_KEYS` adds further aliases, and `registry-types.ts#GENERATED_TOOL_ARG_ALIASES` adds `protocol_id→protocolId`. The exported schema exposes `protocol_id`, which `normalizeToolArgKeys` mirrors to `protocolId` and the handler reads. The historical "protocolId missing from provider schema" claim is **not reproducible** (source-verified).

## Complete trace

- **Registration / availability:** one entry in `advancedReproductionToolEntries`; `TOOL_REGISTRY` unique-name assertion (registry.ts:907–913); `availableToolsForState` hides it until `hasDomain(state,'livestock')` via `LIVESTOCK_ONLY_TOOLS` (1041–1074). Phase `M/A/E` via `isToolAvailableInPhase`.
- **Dispatch:** `runner/dispatcher.ts#invokeToolCore` runs `validateToolArgs` (dispatch schema `validationSchemaFor('livestock', true)` — broad, alias-tolerant) then `normalizeToolArgKeys` then `tool.invoke`. `isSyncProtocolId` guards the id at the handler boundary: an unknown protocol returns `UNKNOWN_PRODUCT` with `data.protocolId`.
- **Handler:** `advancedReproductionToolEntries[0].invoke` → `engine/advanced-reproduction.ts#scheduleSyncProtocol(state, herdId, protocolId, state.clock)`.
- **Engine mutation / gates (exact order, lines 164–227):** unknown protocol → `UNKNOWN_PRODUCT`; unknown herd → `UNKNOWN_HERD`; non-breedable species → `FEEDLOT_NOT_BREEDABLE` or `WRONG_SPECIES`; `isBreedingReady` (age/condition/open) → `BREEDING_NOT_READY`; `protocols.length >= FOUNDATION_BOUNDS.maxSyncProtocols (8)` → `RECORD_CAP_EXCEEDED`; any `!completed` protocol → `PRECONDITION_FAILED`; `finance.cashCents < cost` → `INSUFFICIENT_FUNDS`. On success records `id = SYNC-${herdId}-Y${year}-${n+1}`, `startedYearIndex/Day`, computes `aiOrdinal = monthDayToOrdinal(start, year) + daysToAi`, then `aiYearIndex = floor((aiOrdinal-1)/365)` and `aiDay = aiOrdinal - aiYearIndex*365` — **the AI date rolls into the next year correctly** (`calendarDateFromRunDay`, `monthDayToOrdinal`, `DAYS_PER_CROP_YEAR` imports at lines 8–11). Historical AR-02 "aiDay not rolled over" is **not reproducible** (source-verified).
- **Settlement:** `pay()` (137–155) posts a balanced `veterinary debit / cash credit` via `ledger.ts#postLedgerEntry` and derives `finance.cashCents` from `accountBalanceCents(ledger,'cash')`, so the next tick's cash/ledger invariant holds. No caller-supplied cost.
- **Persistence / invariants:** record appended to `HerdState.advancedReproduction.protocols`; `invariants-extra.ts#assertExpansionState` (652–674) validates `startedDay`, `aiDay ∈ 1..365`, boolean `completed`/`succeeded` and length ≤ 8.
- **Observation / alert:** `advancedReproductionAlerts` emits one alert per unfinished protocol with `enablingTool:'get_advanced_reproduction_status'`; `get_advanced_reproduction_status` returns the raw protocols.
- **Scheduler / Night caller:** none at booking time; resolution is Night (stage 3).
- **Exact source symbols:** `advanced-reproduction.ts#SYNC_PROTOCOLS`, `#isSyncProtocolId`, `#scheduleSyncProtocol`, `#pay`, `#isBreedingReady`, `#breedable`; `state/foundation-seams.ts#FOUNDATION_BOUNDS.maxSyncProtocols`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Single registry entry; schema admits `protocol_id`→`protocolId`, `herd_id`→`herdId`; all three IDs via closed enum `isSyncProtocolId` | Pass |
| Reachable | Livestock domain after `buy_livestock`; breedable/open/ready herd; cash ≥ cost; `M/A/E` phases | Pass |
| Executed | Dispatcher validates + normalizes; handler calls real engine; synchronous mutation + balanced pay | Pass |
| Effective | Record persisted; cash reduced by exactly `profile.costCents`; no caller-controlled economics | Pass |
| Observable / recoverable | `UNKNOWN_PRODUCT`, `UNKNOWN_HERD`, `WRONG_SPECIES`, `FEEDLOT_NOT_BREEDABLE`, `BREEDING_NOT_READY`, `RECORD_CAP_EXCEEDED`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS` are specific and non-destructive; alert names enabling tool | Pass (ARF-M2 blocks recovery after 8) |
| Settled / durable | Balanced ledger posting; cash from ledger; invariant validates record | Pass |
| Repeatable / economical | One unfinished protocol per herd works; **a 9th protocol can never be booked because completed records are never pruned** | **Fail — ARF-M2** |
