# Stage 1: Orientation — vertebrate-pest-farmer

## Stage verdict

Fully functional (source-verified); prior stale-status finding closed.

## Scope

`get_wildlife_status`, `get_field_status`, `get_observation`: noisy observed pressure, staleness, controls and enabling tools without hidden draws.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `get_wildlife_status` entry, order 91.3, phase `*`, read-only | source-verified |
| Reachable | No phase prerequisite; returns nulls before scouting | source-verified |
| Executed | `observedWildlifePressureStatus` + `freshWildlifeObservation` | source-verified |
| Effective | Publishes `observedPressure`, `observationAgeDays`, `staleObservation`, controls with efficacy and payback | source-verified |
| Observable | Freshness and enabling tools disclosed | source-verified |
| Settled | Read-only | source-verified |
| Repeatable | Stable across ticks | source-verified |

## Positive path

An agent sees observed pressure, staleness, installed controls and a decision threshold before installing.

## Negative / guard path

An unscouted field returns nulls, not stale values; an unknown field returns `UNKNOWN_FIELD`.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries (order 91.3)
- src/farmbench/engine/wildlife.ts#observedWildlifePressureStatus#freshWildlifeObservation#controlEfficacy

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
