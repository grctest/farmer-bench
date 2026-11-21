# Stage 2 — Protocol booking

## Intended behavior

`lat.md/livestock-systems.md#Advanced reproduction`: `SYNC_PROTOCOLS` publishes ovsynch, presynch and cosynch with cost, interval and efficacy; `scheduleSyncProtocol` "books one paid protocol on a breedable herd" and `pay` posts the fee through the ledger (`lat.md/finance.md#Ledger`: every money movement is a balanced posting).

## What works now

- `schedule_sync_protocol` is registered in the livestock domain, phases `M/A/E` (`src/farmbench/tools/registry/advanced-reproduction.ts:18-45`), with `herdId`/`herd_id` and `protocolId`/`protocol_id` expressible in the generated schema (verified via `TOOL_REGISTRY` schemas).
- `scheduleSyncProtocol` enforces: known protocol id, herd exists, species breedable, `isBreedingReady`, record cap (`FOUNDATION_BOUNDS.maxSyncProtocols = 8`, `src/farmbench/engine/state/foundation-seams.ts:5-12`), one outstanding protocol, and cash (`src/farmbench/engine/advanced-reproduction.ts:127-152`).
- The fee is a balanced `veterinary` debit / `cash` credit and `finance.cashCents` is recomputed from the ledger (`advanced-reproduction.ts:105-124`). Seed-1 probe: ovsynch returned `OK { id:'SYNC-H-002-0-1', costCents:32000 }`; a second protocol returned `PRECONDITION_FAILED`.
- The stored `SyncProtocolRecord` carries `startedYearIndex/Day`, `aiYearIndex/Day`, `completed`, `succeeded` (`src/farmbench/engine/state/herd-state.ts:33-43`) and passes the state invariant (`src/farmbench/engine/state/invariants-extra.ts:454-476`).

## What is broken / missing now

1. **`cosynch` is rejected (AR-04, Medium).** The doc and the tool description say "cosynch", but `SYNC_PROTOCOLS` keys are `ovsynch`, `presynch`, `co_synch` (`advanced-reproduction.ts:22-41`); `isSyncProtocolId('cosynch')` is false and the tool returns `UNKNOWN_PRODUCT` (`registry/advanced-reproduction.ts:30-32`). Seed-1 probe confirmed `cosynch -> UNKNOWN_PRODUCT`, `co_synch -> OK`. An agent reading the docs cannot book the highest-efficacy protocol.
2. **`aiDay` clamped to 365 with no rollover (AR-05, Medium).** `aiDay: Math.min(365, clock.day + profile.daysToAi)` with the same `yearIndex` (`advanced-reproduction.ts:153-163`). Booking cosynch on day 362 yields `aiDay=365`, resolving three days later rather than seven; there is no `aiYearIndex = yearIndex + 1`. The invariant requires `aiDay <= 365` (`invariants-extra.ts:463-464`), so a naive unclamped fix would need an invariant change too.
3. **No sire/semen argument (AR-06, Medium).** `scheduleSyncProtocol` takes only `(state, herdId, protocolId, clock)` (`advanced-reproduction.ts:127-132`); the tool forwards only `herdId`/`protocolId` (`registry/advanced-reproduction.ts:27-43`). Timed AI later hardcodes `semenSku:'standard'` (`:204-207`). By contrast `manage_livestock action='breed'` accepts `semenSku`/`sireId`, so the assisted path cannot express the technician's selection decision.
4. **Booking is only possible in the day-1 pre-Night window (AR-01).** Once `daysSinceBirth` advances past 0, `isBreedingReady` fails forever within the season (see Stage 1). The "one paid booking per herd" cadence collapses to a single opportunity per run.
5. **Protocol efficacy alone determines the draw threshold** (AR-02): the RNG phase coordinate for timed AI uses only `aiYearIndex` and `herd.id` (`advanced-reproduction.ts:208-220`), so protocol id never enters the seeded draw; cosynch strictly dominates with no trade beyond fee.

## Exact fixes

- Accept `cosynch` as an alias key in `SYNC_PROTOCOLS` (or normalize in `isSyncProtocolId` / the tool's `stringArgAny`), and update the link text in `lat.md/livestock-systems.md#Advanced reproduction`.
- Store an absolute ordinal for the AI due date: `aiYearIndex = yearIndex + floor(overflow/365)`, `aiDay = overflow-day`; relax `invariants-extra.ts:463-464` to accept the rolled date and let `advanceReproductionNight` compare absolute ordinals (it already does at `advanced-reproduction.ts:197-202`).
- Add `semenSku?: string` and `sireId?: string` to `scheduleSyncProtocol` and the `schedule_sync_protocol` tool schema; persist them on `SyncProtocolRecord` and pass them into `conceptionProbability` and the resulting `breedingInputs`.
- Fix the herd-age path from AR-01 so repeat bookings are reachable in later months.

## Findings

AR-01, AR-04, AR-05, AR-06, AR-02.
