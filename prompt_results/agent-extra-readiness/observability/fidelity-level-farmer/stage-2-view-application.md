# Stage 2 - View application

Trace `applyObservability` and `applyAgentObservability`: which slices does each level rewrite?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `applyObservability` live callers | 2 | `providers/prompt.ts:530`; `runner/dispatcher-transcript.ts:91` | source-verified |
| `applyAgentObservability` live callers | 2 | `runner/dispatcher-transcript.ts:72`; `runner/play.ts:179` | source-verified |
| Functions take no `FarmState` | Pass | signatures `observability.ts:185-188,342-351` | source-verified |
| Pure/deterministic | Pass | seed-addressed `canonicalHash` draws (`:72-85`) | source-verified |
| `full` short-circuit | Pass | `:190`, `:353` | source-verified |

## Trace

- `applyObservability(observation, {level, seed})` handles the structured `Observation`:
  - `noisy`: `fields` (water/GDD/temperature), `herds` (health/feed), plus an occasionally added ambiguous alert.
  - `delayed`: filters notices to strictly earlier days, empties `activity.postings`/`events`, keeps only expired alerts.
  - `missing`: drops a 20% subset of `fields`, `herds`, `workOrders`, `notices`, then rewrites `fieldCount`, `workOrderCount`, `workOrderIds`, `noticeCount`.
- `applyAgentObservability(value, {level, seed, currentDay, currentYearIndex, ...})` projects arbitrary read data through `projectValue`, recursing objects/arrays; `missing` filters arrays under `MISSING_RECORD_KEYS`, `delayed` filters current-day records under `CURRENT_DAY_KEYS`, `noisy` rescales known numeric leaves.
- Neither function touches state: they transform values after the handler has produced its read result, and the dispatcher commits no replacement state from a read.
- The `reportKey` is a hash of `level:seed`, so grouping never exposes the raw seed.
