# Stage 1 - Orientation

Trace `get_wildlife_status`, `get_field_status`, and `get_observation`: can the agent see noisy observed pressure, staleness, controls, and enabling tools without hidden draws?

Verdict: **Functional** with a disclosure gap (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_wildlife_status` is registered once in `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (`wildlife.ts:161-266`), domain `field_work`, phase `*`, `readOnly: true`. | source-verified |
| Reachable | Pure read; no cash, inventory or enabling tool. | source-verified |
| Executed | Handler reads the field, `src/farmbench/engine/wildlife.ts#observedWildlifePressureStatus` (`wildlife.ts:641-...`), `freshWildlifeObservation` (`:543-...`), `controlEfficacy` (`:300-...`) and `wildlifeFieldFactor` (`:506-...`). | source-verified |
| Effective | The status read and the damage path share `wildlifeFieldFactor` and the freshness bound `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (30), so a stale sighting is labelled stale instead of shown as current. | source-verified |
| Observable | Status returns `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, an activation notice, per-control efficacy/payback and (with no active controls) per-control recommendations (`src/farmbench/tools/registry/wildlife.ts:190-262`). The field observation adds a `wildlifeObservation` block with pressure, age, confidence and stale flag (`src/farmbench/engine/observe-alerts.ts:3486-3524`). | source-verified |
| Recoverable | Unknown field returns `UNKNOWN_FIELD`; enabling tools are named (`get_wildlife_status`, `install_wildlife_control`). | source-verified |

## Trace

- Static catalogue: farm observation publishes `catalogues.wildlife` with every control (targets, cost, efficacy, persistence, habituation), every species (crops, peak/spread days, vulnerable window, damage per animal-day) and a per-species economic threshold (`src/farmbench/engine/observe.ts:602-631`).
- Per-field read: `get_wildlife_status { fieldId }` -> pressure status (null when stale), controls with remaining efficacy, damage factor and recommendations.
- Hidden state: the seeded per-species pressure is never published; only a noisy sighting and the aggregate damage factor are. This is the core disclosure gap (W-01).
- No seam: status returns `seamActive: false`, null pressure, factor 1.
