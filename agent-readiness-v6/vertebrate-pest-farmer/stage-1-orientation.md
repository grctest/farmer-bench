# Stage 1: Orientation — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_wildlife_status`, `get_field_status` and `get_observation`: noisy observed pressure, staleness, controls, enabling tools and hidden truth; no private draws should leak.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_wildlife_status` in `wildlifeToolEntries` (`field_work`, `*`, read-only); `get_field_status` in `observabilityToolEntries` (`*`); `get_observation` in `observeToolEntries` (`*`) | source-verified |
| Provider schema / fallback / aliases | `get_wildlife_status` accepts `fieldId`/`field_id`; no fallback entry (common keys only); read-only | source-verified |
| Dispatcher validation | Closed schema; unknown field returns `UNKNOWN_FIELD` | source-verified |
| Handler | `get_wildlife_status` maps last observation values, installed controls, `controlEfficacy` and treatment decisions; hidden `wildlifePressure` truth is never published | source-verified |
| Engine mutation | None | source-verified |
| Scheduler / Night caller | Reads consume persisted `field.wildlife`; Night damage uses seeded truth in `wildlifeFieldFactor` | source-verified |
| Persisted state / invariants | `field.wildlife.observations`/`controls` persist; capped and bounded | source-verified |
| Observation / alert | `wildlifeAlerts` names enabling tools `scout_wildlife`/`install_wildlife_control`; status shows latest pressure without freshness (M-62-1) | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent reads noisy per-species pressure, installed controls and remaining efficacy for a field, with alerts pointing to the next enabling tool.

## Negative / guard path

`get_wildlife_status` calls `observedWildlifePressure(field)` without `state.clock`, so the maximum of the latest observation is shown even when older than `WILDLIFE_OBSERVATION_MAX_AGE_DAYS`; `wildlifeAlerts` and damage use freshness-aware reads (M-62-1).

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries#get_wildlife_status
- src/farmbench/engine/wildlife.ts#observedWildlifePressure#freshWildlifeObservation#wildlifePressure#WILDLIFE_OBSERVATION_MAX_AGE_DAYS#wildlifeAlerts
- src/farmbench/tools/registry/observability.ts#get_field_status
- src/farmbench/tools/registry/observe.ts#get_observation

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-1 (Medium)** — status ignores observation freshness.
