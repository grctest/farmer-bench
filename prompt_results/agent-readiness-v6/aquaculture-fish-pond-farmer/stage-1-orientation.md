# Stage 1 - Orientation

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_fish_pond_status`, `get_observation`, `get_profit_levers`,
`get_enterprise_status`, `get_lifecycle_chain` (enabling tool named by pond
actions).

## Evidence matrix

| Gate | Result | Tool | Registration / availability | Handler | Observation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_fish_pond_status` | one entry, domain `livestock`, phase `*`, no availability predicate | `fishPondStatus` | ponds with grow-out, late-harvest days, survival, health, condition, harvest readiness, provisional economics | `src/farmbench/tools/registry/crop-animal-expansion.ts:698-735`; `animal-enterprises.ts#fishPondStatus` | source-verified |
| Exposed | Pass | `get_observation` | one entry, phase `*` | observation builder | notices and alerts incl. `POND_*` codes | `src/farmbench/tools/registry/observe.ts:315`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Exposed | Pass | `get_profit_levers` | one entry | profit-lever readout | generic levers | `src/farmbench/tools/registry/profit-levers.ts:21` | source-verified |
| Exposed | Pass | `get_enterprise_status` | one entry, domain `markets` | diversified/apiary/energy readout | **no pond rows** | `src/farmbench/tools/registry/diversification.ts:424-...` | source-verified |
| Reachable | Pass | pond discovery before construction | pond tools are not in `LIVESTOCK_ONLY_TOOLS` and carry no `prerequisite`, so they stay visible with zero livestock | `availableToolsForState` | `get_fish_pond_status` returns `{ponds: []}` plus economics | `src/farmbench/tools/registry.ts:942-978` | source-verified |
| Reachable | Pass | aquaculture domain | active only once a pond exists (`activeDomains`) | n/a | `domainCapabilityMap` marks `aquaculture` present from pond count | `src/farmbench/engine/active-domains.ts:31-32,88-95` | source-verified |
| Effective | Pass | orientation readout | the generic enterprise status deliberately omits ponds, so the pond catalogue is the dedicated status tool, not the generic one | n/a | `get_fish_pond_status` publishes `economics` incl. `centsPerLb`, `constantId`, `limitation` | `crop-animal-expansion.ts:706-734`; `animal-enterprises.ts#fishProvisionalPrice` | source-verified |
| Observable | Pass | notices | `POND_SEASON`, `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_MORTALITY`, `POND_HARVEST_READY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` | `addNotice` in `advanceAquacultureNight` | each notice text names its enabling tool | `src/farmbench/engine/animal-enterprises.ts:835-843,1029-1079` | source-verified |
| Recoverable | Pass | lifecycle chain | `get_lifecycle_chain` publishes the aquaculture season chain with duties and tool names | `AQUACULTURE_SEASON_CHAIN` | season days 60-330 | `src/farmbench/engine/lifecycle-chains.ts:318-358` | source-verified |

## Notes

- The prompt warns not to treat `get_enterprise_status` as the pond
  catalogue. Current source confirms it reports agritourism, energy sites,
  digesters and apiary contracts only; no pond rows are present.
- Discoverability is complete for reads: all seven pond tools are registered
  unconditionally and remain provider-visible with no livestock on the farm.
