# Verification - fidelity-level farmer

## Environment and mode

- Workspace: `/workspace/farmer-bench` only.
- Batch rules: `prompt_results/_rerun/RULES.md` - source-only audit, no
  dispatcher probes, no live model, no full test suite, no edits outside the
  target folder.
- Runtime behavior: **not re-probed**. No fixed-seed run under any fidelity level
  was executed.
- Mount health: no Input/output error (EIO) encountered; no path was skipped.

## What was verified (source reads)

| claim | method | result |
|---|---|---|
| `get_observation` registered/routed | `tools/registry/observe.ts:312-320`; `registry.ts:134` | verified |
| Live callers of both transforms | `providers/prompt.ts:532`; `runner/dispatcher-transcript.ts:72,91`; `runner/play.ts:179` | verified |
| `full` is exact identity | `runner/observability.ts:189-190,352-353` | verified |
| `noisy` rewrites values only | `:98-150,196-211,435-446` | ids/counts verified; magnitudes (FL-02) and bounds (FL-07) wrong |
| `delayed` hides current-day notices | `:213-240`; `:283-289,431-434,470-505` | main notices correct; reads leak future dates and over-delete (FL-03); postings/noticeCount (FL-04) |
| `missing` republishes counts | `:242-274` vs `:388-468` | main observation partially; reads not at all (FL-01/FL-05) |
| Projection is view-only | no `FarmState` in either function; applied after read-only handlers (`dispatcher-transcript.ts:64-72`) | verified |
| Level source | `runner/dispatcher.ts:480-483`; `runner/scenario-library.ts:789-792` | verified |

## What was not verified

- Cross-level settlement equality over a 365-day season, the actual prompt
  contents under each level, and the play-briefing behavior were not observed.
- The over-deletion case in FL-03 is reasoned from `isCurrentDayRecord`'s
  `Array.some`, not from a constructed payload.

## Queries used (scoped to the workspace)

- `applyObservability|applyAgentObservability|OBSERVABILITY_LEVELS`
- `CURRENT_DAY_KEYS|MISSING_RECORD_KEYS|NOISY_NUMERIC_KEYS|withoutCurrentDay|isCurrentDayRecord`
- `observabilityReportKey|parseObservabilityLevel|noisyScalars`
- `boundToolResultData|observationWithSessionContext`
