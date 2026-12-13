# Stage 1 - Orientation

Are breedable species, age/condition, open status, pending AI, transfers and next actions visible?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Reproduction status | `get_advanced_reproduction_status` (read-only, phase `*`) | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` order 94.92; hidden by `LIVESTOCK_ONLY_TOOLS` until `hasDomain(state,'livestock')` | inline handler | none | - | reads `herd.advancedReproduction` | returns per-herd protocols/transfers and `pending` count | none | same | source-verified |
| Herd status | `get_herd_status herd_id detail cursor limit` | `foundation.ts` order 1, phase `*` | herd view | none | - | reads `breeding`, `daysSinceBirth`, `conditionScore`, health | exposes breeding state, days bred, withdrawal, care | none | `src/farmbench/tools/registry/foundation.ts` | source-verified |
| Genetics | `get_genetics` | `src/farmbench/tools/registry/advanced-systems.ts` order ~? (advanced group) | inline | none | - | reads genetics ledger | EPDs/inbreeding per herd | none | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | source-verified |
| Observation alerts | `get_observation` | `observe.ts#observeToolEntries` order 0 | `buildObservation` | none | - | - | merges `advancedReproductionAlerts` (`src/farmbench/engine/observe-views.ts` line ~4511) | none | `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts` | source-verified |
| Breedable species | - | - | - | - | - | - | `breedable`: `dairy_cow`, `beef_cow_calf` -> cow; `sheep` -> ewe; feedlot rejected | - | `src/farmbench/engine/advanced-reproduction.ts#breedable` | source-verified |

## Assessment

All expected reads exist and are provider-visible once a herd exists. Open status and breeding state come from `get_herd_status` (the herd view projects `herd.breeding`), pending AI and transfers from `get_advanced_reproduction_status`, and pending-AI alerts from `get_observation`. No finding at this stage.
