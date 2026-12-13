# Stage 1 - Orientation

The agent can see herd, species, welfare, predation, observation and profit-lever state before acting, all through provider-visible read tools.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Herd status | `get_herd_status` | `foundation` registry entry | Read handler | None | - | Reads herds, care, withdrawal, production | Herd rows with detail | - | `src/farmbench/tools/registry/foundation.ts:137` | source-verified |
| Species status | `get_species_status` | `speciesHusbandryToolEntries` | Read handler | None | - | Reads species detail, chores, contamination exposure | Due chores and contaminated egg lots | - | `src/farmbench/tools/registry/species-husbandry.ts:81` | source-verified |
| Welfare | `get_welfare_report` | `animalCareToolEntries` | Read handler | None | - | Reads care ledgers and welfare state | Welfare report | - | `src/farmbench/tools/registry/animal-care.ts:858` | source-verified |
| Predation status | `manage_predation action=status` | `predationToolEntries` | Action handler | None for status | `advancePredationNight` | Reads controls, risk, dead stock | Risk and controls | - | `src/farmbench/tools/registry/predation.ts:27`; `src/farmbench/engine/predation.ts#advancePredationNight` | source-verified |
| Observation | `get_observation` | observe registry | Read handler | None | - | Projects alerts, deadlines and domain slices | Names enabling tools | - | `src/farmbench/tools/registry/observe.ts:315`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Profit levers | `get_profit_levers` | `profitLeversToolEntries` | Read handler | None | - | Reads enterprise levers | Advisory | - | `src/farmbench/tools/registry/profit-levers.ts:21` | source-verified |

## Walk decision

- Hoof/shear/drench due dates, care reasons, BCS, pasture/feed cover, predator
  risk and enabling tools are visible through these reads: **present**
  (source-verified at the named tools and the observations they project).
- Fully functional: **yes**.
