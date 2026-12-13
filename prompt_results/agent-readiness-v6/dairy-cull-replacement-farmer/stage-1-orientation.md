# Stage 1 - Orientation

Are age, production, condition, SCC, cull class/value, empty stalls, replacement due and slot capacity visible?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Herd status | `get_herd_status herd_id detail cursor limit` | `foundation.ts` order 1, phase `*` | herd view | none | - | herd fields | age, health, condition, SCC, lactation, breeding, replacement (`replacementTargetForHerd`), cull view | none | `src/farmbench/tools/registry/foundation.ts` | source-verified |
| Genetics | `get_genetics` | `advanced-systems.ts#advancedSystemsToolEntries` | inline | none | - | genetics ledger | EPDs, inbreeding | none | same | source-verified |
| Observation | `get_observation` | `observe.ts#observeToolEntries` order 0 | `buildObservation` | none | - | - | `sales.culls[]` (`herdId, speciesId, head, cullClass, monthsLate, reason, readQuoteCentsPerHead, enablingTool: 'manage_livestock action:sell'`) and `sales.disposal[]` | none | `src/farmbench/engine/observe.ts#SalesCullObservation`, `src/farmbench/engine/observe-views.ts` | source-verified |
| Processor queue | `get_processor_queue` | `registry-livestock-depth` group | inline | none | - | processor bookings | slots, booked head, pickups | receivables | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified |
| Empty stalls / capacity | `get_herd_status`, `buy_livestock` rejection data | - | - | - | - | housing occupancy | `HOUSING_CAP_EXCEEDED` / `HOUSING_FULL` with cap, current, requested | - | `src/farmbench/engine/housing.ts#checkHousingCapacity`, `#HOUSING_FULL` | source-verified |

## Assessment

All required state is discoverable: the herd view carries age/condition/SCC/replacement/cull reads, the observation carries cull candidates with a state-derived quote, and housing headroom is returned on rejection. No finding at this stage.
