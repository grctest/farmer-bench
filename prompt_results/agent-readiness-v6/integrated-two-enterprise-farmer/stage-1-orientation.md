# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: both domains, prerequisites, care/work deadlines and shared capacity are visible before starting.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Domain activation | `activeDomains`/`hasDomain` (`src/farmbench/engine/active-domains.ts`) - `farm` always, `livestock` on a herd, `bees` on colonies | source-verified |
| State hub | `FarmState = FarmCore & Partial<ExtendedFarmSystems>` (`src/farmbench/engine/state/types.ts`) | source-verified |
| System set | `createStandardSystems` + `assertSameSystemSet` (`src/farmbench/engine/systems.ts`, `tick.ts`) | source-verified |
| Herd reads | `get_herd_status` (care status, reserves, withdrawal) | source-verified |
| Apiary reads | `get_apiary_quality` (`apiaryObservationProjection`) | source-verified |
| Field reads | `get_field_status` (`observability.ts` -> `getFieldStatus`) | source-verified |
| Capacity | `get_action_capacity` (`scheduler.ts:193`) -> `capacityResourcesForState` (`scheduler/capacity.ts`) | source-verified |
| Levers/observation | `get_profit_levers`, `get_observation` | source-verified |

Read-only stage; no settlement gates.

No findings at this stage.
