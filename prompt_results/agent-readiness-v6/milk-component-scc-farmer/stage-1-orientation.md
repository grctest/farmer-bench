# Stage 1 - Orientation

Are lactation, components, SCC, tank temperature, cooler state, withdrawals and next actions visible?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Herd status | `get_herd_status herd_id detail cursor limit` | `foundation.ts` order 1, phase `*` | herd view | none | - | reads breeding, lactation, SCC, mastitis, withdrawal, care, tank fields | projects herd detail incl. milk/withdrawal | none | `src/farmbench/tools/registry/foundation.ts` | source-verified |
| Dairy status | `manage_dairy action=get_dairy_status herdId` | `animal-care.ts#animalCareToolEntries`, livestock-gated | inline | none | - | reads `tankTempC`, `cooler`, `dumpShare`, `milkHold*`, `scc`, `mastitis`, withdrawals, parlor qualification | returns all of those plus `enablingTool` | none | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Observation | `get_observation` | `observe.ts#observeToolEntries` order 0 | `buildObservation` | none | - | - | bulk-tank block (`bulkTankObservation`) with `tankTempC`, `coolingOk`, `dumpShare`, `tankSafeMaxC` (`observe-views.ts` line ~3758) | none | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` | source-verified |
| Withdrawal | herd view + `get_dairy_status` | - | - | - | - | `herd.treatments` | `milkHoldActive/Remaining`, `withdrawalTicksRemaining` | - | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified |

## Assessment

All required reads are visible. `get_dairy_status` is unusually complete: tank temperature, installed vs required cooler capacity, `holdsTarget`, graded dump share, bound tank machine, milk hold, antibiotic screen, milking counts, SCC, mastitis, withdrawal ticks and a validated enabling tool. The observation carries the same bulk-tank summary. No finding at this stage.
