# Stage 1 - Orientation

Discovery tools must make due dates, care reasons, BCS, pasture/feed cover, predator risk and enabling tools visible.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:136`), `get_species_status` (`src/farmbench/tools/registry/species-husbandry.ts:81`), `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:884`), `manage_predation status` (`src/farmbench/tools/registry/predation.ts:27`), `get_observation` (`src/farmbench/tools/registry/observe.ts:315`), `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts:21`). | source-verified |
| Reachable | Pass | All are read/status actions with no hidden prerequisite. | source-verified |
| Executed | Pass | Handlers read herd, species, welfare, predation and observation state. | source-verified |
| Effective | Pass | `speciesChoreAlerts` publishes due/missed chores with enabling tools (`src/farmbench/engine/species-husbandry.ts:657-789`); guardian-yard siting alerts name repair/water/assign tools (`:702-731`). | source-verified |
| Observable/recoverable | Pass | Alerts include `enablingTool`; `get_species_status` reports due count and contaminated egg lots (`tools/registry/species-husbandry.ts:88-106`). | source-verified |
| Settled/durable | Pass | Reads persisted herd/care/predation state; no mutation. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tools/schema: the six reads above.
- Registration/availability: foundation, livestock, predation, observation and profit-lever groups; all read tools are provider-visible.
- Handler: each registry entry invokes a state-derived view.
- Engine mutation: none (read-only).
- Scheduler/Night caller: `advanceSpeciesChoresNight` feeds due-work state (`src/farmbench/engine/species-husbandry.ts`).
- Persisted state/invariants: herd `care`, `speciesDetail`, `predation`, pasture and welfare seams.
- Observation/alert: `speciesChoreAlerts`, `get_welfare_report`, `get_observation`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** Runtime not re-probed.
