# Stage 1: Orientation — IPM scout farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Pest pressure, crop stage, scouting recency, resistance, sensor/subscription precision and bounded history visible before a decision.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`, `get_scouting_history`, `get_observation` all phase `'*'` | source-verified |
| Provider schema / fallback | `cursor`/`limit` bounded at 200 for history reads | source-verified |
| Dispatcher validation | Read-only; no state mutation | source-verified |
| Handler | `observability`/`info` read handlers derive from field and info state | source-verified |
| Engine mutation | None on reads | source-verified |
| Scheduler / Night caller | Night pest/infection pass writes `infectionPressure` consumed by advice (`agronomy.ts:1471-1472`) | source-verified |
| Persisted state / invariants | `SCOUTING_HISTORY_LIMIT=12`, `MAX_BENEFICIAL_RELEASES_PER_FIELD=6` | source-verified |
| Observation / alert | `buildObservation` publishes scouting/resistance opportunities and enabling tools | source-verified |
| Ledger / NAV / scoring | No posting on reads | source-verified |

## Positive path

The agent sees stage, pressure, latest scout age and per-mode resistance before choosing to treat.

## Negative / guard path

A bare field returns `NO_CROP` for scouting; history reads are bounded, so stale records cannot accumulate unbounded.

## Exact source citations

- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/scouting.ts#SCOUTING_HISTORY_LIMIT`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
