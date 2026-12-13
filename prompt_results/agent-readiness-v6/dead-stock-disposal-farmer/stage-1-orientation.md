# Stage 1 - Orientation

Can an agent see deaths, undisposed stock, severity, deadline clocks and the enabling tools before acting?

Evidence class: **source-verified** unless noted. Runtime behaviour **not re-probed**.

## Trace

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Herd status | `get_herd_status herd_id detail cursor limit` (foundation entry, phase `*`) | `src/farmbench/tools/registry/foundation.ts` entry at order 1 | `invokeE2` -> herd view builder | none (read-only) | - | reads `herd.movements`, `herd.care.recentTasks` | publishes `disposalCompoundingPreview` per herd | none | `src/farmbench/tools/registry/foundation.ts#getHerdStatus` (entry), `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview` | source-verified |
| Observation | `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 0 | `buildObservation` | none | - | - | `sales.disposal[]` with `herdId, deathDay, deadlineHours, disposed, daysSinceDeath, enablingTool` | none | `src/farmbench/engine/observe-views.ts` (disposal slice builder), `src/farmbench/engine/observe.ts#Observation` | source-verified |
| Waste status | `get_waste_status` | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` order 40 | inline handler | none | - | reads `extendedSystems.waste.lastCollectionDay/YearIndex` | returns pickup due, `nightSweep.enablingTool: 'collect_waste'` | none | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` | source-verified |
| Spills | `get_spill_status` | same group, order 41 | inline handler | none | - | reads `waste.spills` | resolved `reportStatus` per spill | none | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` | source-verified |
| Predation | `manage_predation action=status` | `src/farmbench/tools/registry/predation.ts#predationToolEntries` order 95.4, phase `M/A/E` | inline switch | none for `status` | - | reads `herd.predation` | lists events, controls, `disposalMethod`, bedding, pests, last hygiene day; alerts with `enablingTool: 'manage_predation'` | none | `src/farmbench/tools/registry/predation.ts#predationToolEntries` | source-verified |
| Death record | - | - | - | `appendHerdMovement({kind:'death'})` on Night losses and lost calves | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | `herd.movements[]` (bounded by herd seam invariants) | visible through the reads above | none | `src/farmbench/engine/livestock-tick.ts` lines 1815-1845 | source-verified |

## Assessment

Visible: deaths (movement history), undisposed stock (`disposed` flag and compounding preview), severity-derived `deadlineHours`, `daysSinceDeath`, and some enabling hints. 

Gap: the observation disposal slice's `enablingTool` is `manage_livestock` (`src/farmbench/engine/observe-views.ts`, disposal slice builder), but `manage_livestock` has no dead-stock dispose action - `MANAGE_LIVESTOCK_ACTIONS` (`src/farmbench/tools/livestock/registry-livestock.ts`) has no `dispose`, and the live dispose entries are `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts`) and `manage_predation action=dispose` (`src/farmbench/tools/registry/predation.ts`). This is **F3**.

`get_herd_status` does publish `disposalCompoundingPreview` (`code`, `deadlineDays`, `daysLate`, `wouldBeChargeCents`, `entericPressure`) from `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview`, so a diligent agent can find the charge clock by reading every herd - but `get_herd_status`'s published description does not mention the field.
