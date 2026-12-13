# Stage 1 - Orientation

Can the agent discover sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare and weight-class timing before committing stock?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Herd/head/gates | `get_herd_status herd_id detail cursor limit` | `foundation.ts` order 1, phase `*` | herd view | none | - | herd fields | head, health, withdrawal, standstill, quarantine, market weight | none | `src/farmbench/tools/registry/foundation.ts` | source-verified |
| Processor queue | `get_processor_queue` | `markets.ts#marketsToolEntries`, description "remaining daily slot capacity used by send_to_processing" | inline | none | - | `scheduled` processing items, slot ledger | queue and remaining capacity | receivables summary | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified |
| Movements | `get_livestock_movements` | movement-read entry | inline | none | - | `herd.movements` | movement history and certificates | - | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Weight advice | `manage_markets action=weight` | `market-rhythm.ts#marketRhythmToolEntries` | `weightClassAdvice` | none | - | reads herd weight/age | advice only | - | `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` | source-verified |
| Observation | `get_observation` | `observe.ts#observeToolEntries` order 0 | `buildObservation` | none | - | - | sales slices (culls, disposal, auctions, processor), herd alerts, deadlines | none | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts` | source-verified |

## Assessment

The needed reads exist and are provider-visible. Capacity is discoverable before booking. No finding at this stage.
