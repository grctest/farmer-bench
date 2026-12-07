# Stage 1 - Orientation

Discover vertebrate pressure, staleness, installed controls and enabling tools without hidden draws.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_wildlife_status`, `get_field_status`, `get_observation` and `scout_wildlife`/`install_wildlife_control` are registered. |
| Reachable | Pass | Status is phase `*`; field status is phase `*`. |
| Executed | Pass | Status handler reads fresh observations, controls, damage factor and recommendations. |
| Effective | Partial | Noisy observed pressure is shown, but hidden pressure remains authoritative after scouting and is not exposed. |
| Observable/recoverable | Pass | Status names stale observations and enabling tools; recommendations are state-derived. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | N/A | Read-only. |

## Trace

- **Tool/schema:** `get_wildlife_status` (`*`, read-only) at `src/farmbench/tools/registry/wildlife.ts:160-265`; `get_field_status` and `get_observation` in the observation groups.
- **Registration/availability:** `wildlifeToolEntries` order 91.3; no `available` predicate.
- **Handler:** reads one field by `fieldId`/`field_id`, then returns `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, activation notice, per-control recommendations and installed-control efficacy/payback data (`src/farmbench/tools/registry/wildlife.ts:170-262`).
- **Engine mutation:** none. Calls `observedWildlifePressureStatus`, `freshWildlifeObservation`, `wildlifeFieldFactor`, `wildlifeTreatmentDecision` and `controlEfficacy` (`src/farmbench/engine/wildlife.ts:273-404`, `506-603`).
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads `field.wildlife.controls/observations`; caps in `MAX_WILDLIFE_CONTROLS_PER_FIELD` and `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` (`src/farmbench/engine/wildlife.ts:138-142`).
- **Observation/alert:** high fresh pressure raises `wildlife:<field>` with `install_wildlife_control` or `scout_wildlife`; high pressure also raises a crop-damage complaint alert (`src/farmbench/engine/wildlife.ts:807-858`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`; `src/farmbench/engine/wildlife.ts#observedWildlifePressureStatus`.
- **Evidence class:** source-verified.

## Stage result

Orientation is usable: stale sightings are labelled, controls and recommendations are visible, and the damage factor is published. The model still hides the seeded pressure that drives the factor (IC-62-1).
