# Stage 1: Orientation — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_wildlife_status`, `get_field_status` and `get_observation` exposing noisy observed pressure, staleness, installed controls and enabling tools without hidden draws.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry / phase | `get_wildlife_status`: one `field_work` entry, phase `*`, `readOnly: true` | source-verified |
| Status payload | `observedWildlifePressureStatus(field, clock)` returns pressure, age and `stale`; absent observations return nulls | source-verified |
| Freshness authority | `freshWildlifeObservation` uses `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` | source-verified |
| Controls readout | Each control returns `controlEfficacy` and an advisory payback decision | source-verified |
| Observation | `buildObservation` publishes the `wildlife.controls` catalogue (targets, cost, efficacy, persistence, habituation) with `enablingTool: 'install_wildlife_control'` | source-verified |
| Hidden truth | `wildlifePressure` is seeded and not published; only noisy observations are exposed | source-verified |
| Ledger / NAV | Read-only, no posting | source-verified |

## Positive path

An agent sees a 10-day-old noisy pressure reading, installed-control efficacy and the next tool to call, or explicit nulls for never-scouted fields.

## Negative / guard path

A stale observation yields `observedPressure: null` and `staleObservation: true`; the prior v6 finding that stale values were shown as current is **closed**.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries (order 91.3)
- src/farmbench/engine/wildlife.ts#observedWildlifePressureStatus#freshWildlifeObservation#WILDLIFE_OBSERVATION_MAX_AGE_DAYS
- src/farmbench/engine/observe.ts#buildObservation#wildlife

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-2 (Medium):** advisory payback is published without its advisory flag.
