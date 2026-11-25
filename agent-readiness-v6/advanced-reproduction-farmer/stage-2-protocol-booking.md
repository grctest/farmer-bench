# Stage 2 — Protocol booking

## Stage verdict

Partially functional. `ovsynch`, `presynch` and `co_synch` are admitted by schema, booked once per herd with fixed cash cost and a bounded record set; the staged AI date is persisted. Runtime settle/repeat success is not re-probed (source-verified; runtime not re-probed).

## Scope

Verify `schedule_sync_protocol` with exact IDs `ovsynch`/`presynch`/`co_synch`: schema parity, one incomplete protocol per herd, cost, interval and cash posting.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `schedule_sync_protocol` at `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` (order 94.9, domain livestock, phase `M/A/E`); spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:188`. | source-verified |
| Provider schema / fallback / aliases | `TOOL_ARG_KEYS_BY_NAME['schedule_sync_protocol']` includes `herdId`, `herd_id`, `protocolId`, `protocol_id`; `TOOL_ARG_ALIASES` maps `herd_id`→`herdId` (`src/farmbench/tools/registry-types.ts:206-267`). Handler reads `protocolId`/`protocol_id` via `stringArgAny`. | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` uses the closed fallback schema; unknown IDs are rejected by `isSyncProtocolId` in the handler with `UNKNOWN_PRODUCT`. | source-verified |
| Handler | `registry/advanced-reproduction.ts:27-43`: checks `isSyncProtocolId`, forwards `state.clock` to `scheduleSyncProtocol`. | source-verified |
| Engine mutation | `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS` (:23-42: 10/14/7-day; 32k/26k/38k cents; efficacy 1.05/1.0/1.1), `#scheduleSyncProtocol` (:133-194): species/readiness/cap/incomplete/cash gates, `aiDay = min(365, day+daysToAi)`, `pay()` debit veterinary/credit cash. | source-verified |
| Scheduler / Night caller | AI resolution deferred to `advanceReproductionNight` via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` :553; no immediate AI at booking. | source-verified |
| Persisted state / invariants | `SyncProtocolRecord` on `herd.advancedReproduction.protocols`; bounded by `FOUNDATION_BOUNDS.maxSyncProtocols` (8) and checked in `src/farmbench/engine/state/invariants-extra.ts:455-478`. | source-verified |
| Observation | `get_advanced_reproduction_status`; `advancedReproductionAlerts` mirrors pending protocols into `buildObservation`. | source-verified |
| Ledger / NAV / scoring | Balanced `postLedgerEntry` in `#pay`; `finance.cashCents = accountBalanceCents(ledger,'cash')`; `assertStateInvariants` enforces cash/ledger agreement. | source-verified |

## Positive path

A breedable open cow herd with ≥32,000 cents books `ovsynch`; one `SyncProtocolRecord` is appended, veterinary is debited 32,000, cash credited, and `aiDay` is recorded as `min(365, day+10)`.

## Negative / guard path

Unknown protocol → `UNKNOWN_PRODUCT`; non-breedable species → `WRONG_SPECIES`; not-ready/open-age or condition → `BREEDING_NOT_READY`; 8 records → `RECORD_CAP_EXCEEDED`; any incomplete protocol → `PRECONDITION_FAILED`; insufficient cash → `INSUFFICIENT_FUNDS`. No state mutation on rejection.

## Citations

`src/farmbench/tools/registry/advanced-reproduction.ts:16-45`; `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS`, `#scheduleSyncProtocol`, `#isBreedingReady`, `#pay`; `src/farmbench/engine/labor-system.ts:553`; `src/farmbench/engine/state/foundation-seams.ts:12`.

## Stage findings

- No wiring defect confirmed for protocol booking; the stage remains partially functional only because no runtime proof exists.
