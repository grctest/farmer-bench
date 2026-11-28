# Stage 2 — Protocol booking (Partially functional)

Protocols are exact, capped and paid, but the provider schema omits the protocol identifier and year-end intervals are clamped.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Fail | source-verified | handler reads `protocolId`/`protocol_id` (`advanced-reproduction.ts:30-37`); exported schema from `fallbackArgKeysFor` omits them (`input-schema-fallbacks.ts:616-645`, `registry.ts:256-268`) |
| Reachable | Pass | source-verified | `isSyncProtocolId` gate; livestock domain; phase M/A/E |
| Executed | Pass | source-verified | `scheduleSyncProtocol:150`: breedable, breeding-ready, one incomplete protocol per herd (`:170`), cap `FOUNDATION_BOUNDS.maxSyncProtocols` (`:167`) |
| Effective | Pass | source-verified | `profile.costCents` debited, record persisted with `aiDay` |

## Trace

`SYNC_PROTOCOLS` defines exact `ovsynch`/`presynch`/`co_synch` with 10/14/7-day intervals (`advanced-reproduction.ts:41-55`). Booking returns `UNKNOWN_PRODUCT`, `WRONG_SPECIES`, `BREEDING_NOT_READY`, `PRECONDITION_FAILED`, `RECORD_CAP_EXCEEDED` or `INSUFFICIENT_FUNDS`. Two defects: AR-01 (schema) and AR-02 (`Math.min(365,...)` at `:183`).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Protocol ids/admission | source-verified | `advanced-reproduction.ts:41-55`, `#scheduleSyncProtocol:150` |
| Schema omits protocolId | source-verified | `input-schema-fallbacks.ts:616-645`, `registry.ts:256` |

Findings AR-01 (high), AR-02 (high). No runtime probe.
