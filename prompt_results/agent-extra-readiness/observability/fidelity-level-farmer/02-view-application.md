# 02 — View application

## Question

Trace `applyObservability` and `applyAgentObservability` and confirm which slices each level rewrites.

## Verdict

**Pass for the callers and the view-only boundary; partial for read-tool coverage.** Both published helpers have live callers, never touch canonical state, and apply to the observation at the expected boundaries. The read-tool projection (`applyAgentObservability`) is broader than the documents describe and has the F-01/F-03/F-05 defects.

## Live callers (source-verified)

| Helper | Live caller chain | Scope |
|---|---|---|
| `src/farmbench/runner/observability.ts#applyObservability` | `dispatcher-transcript.ts#observationWithSessionContext` (line 364) ← `dispatcher.ts#invokeTool` (line 1086); `providers/prompt.ts#buildDayPrompt` (line 554) ← `providers/session.ts#runProviderDay`; `runner/play.ts#playBriefing` (line 180). | `get_observation` results and the provider prompt observation. |
| `src/farmbench/runner/observability.ts#applyAgentObservability` | `dispatcher-transcript.ts#observationWithSessionContext` (line 345) ← `dispatcher.ts#invokeTool`, guarded by `tools/registry-types.ts#isReadOnlyTool`. | Every non-`get_observation` read-only tool result. |
| `src/farmbench/runner/observability.ts#observabilityReportKey` | Called by `applyObservability` and `applyAgentObservability`; comment-documented as grouping metadata. | Not consumed outside `observability.ts` (F-06). |
| `#parseObservabilityLevel` / `#isObservabilityLevel` | `dispatcher.ts#createSession`, `cli/commands/play.ts`, `settings.ts`. | Level validation. |

The `applyObservability` transform is pure: `full` returns the same reference; non-full returns copies (`...observation`). No caller writes the transformed object back into `session.run.state`.

## Exact rewrites per level (source)

| Level | `applyObservability` (observation) | `applyAgentObservability` (read tools) |
|---|---|---|
| `full` | returns input untouched, no `observability` block | returns input untouched |
| `noisy` | rescales `fields[].soilWaterMm` ±8 % (zone copies share the field factor), `gddAccrued` ±3 %, `soilTemperatureC` ±1 °C, `herds[].healthPct` ±3 points, `feedReserveKg` ±5 %; may inject `observability:ambiguous-alert`; writes `observability` notes + reportKey | scales numeric keys present in `NOISY_NUMERIC_KEYS` (or all numbers only when `noisyScalars` is passed; dispatcher does not pass it); wraps bare arrays |
| `delayed` | filters `notices` on `day < current day`; clears `activity.postings`, `activity.events`, `activity.transcript`; keeps persistent alerts and alerts with `expiresAtTick <= tick`, withholds active time-limited alerts and adds a note | clears any `transcript` key; recursively filters any array record whose `day`/`runDay` is `>= current day`; applies `withoutCurrentDay` under `CURRENT_DAY_KEYS` |
| `missing` | drops fields/herds/workOrders/notices/alerts/deadlines at 20 % per id (`withoutRecord`); recomputes `fieldCount`, `workOrderCount`, `workOrderIds`, `noticesShown`; prunes `advisoryProjection`, `parlourCrew`, `readiness.herdCare` | drops array records at 20 % per id under root and `MISSING_RECORD_KEYS`; reconciles `{items,total,nextCursor}` page totals |

## Runtime checks (`runtime-probed`, seed 1, day 1)

- `applyObservability(obs, {level:'full'}) === obs` is `true`.
- Non-full levels return new objects, set `observability.level`, `observability.reportKey` (64-hex), and notes; `JSON.stringify(full)` is unchanged after all calls.
- `get_observation` at level `delayed` has `activity.transcript.length = 0`, `activity.postings.length = 0`, `activity.events.length = 0`.
- `get_observation` at level `missing` retains `observability.level = "missing"` and a note; `noticeCount` equals the pre-omission count while `noticesShown` is the projected length.

## What works

- The transform is seeded, deterministic and read-only.
- The dispatcher projects exactly once per read result; there is no double application.
- `reportKey` is published consistently and does not contain the raw seed.

## What is broken or missing

- **F-06 (Medium):** `observabilityReportKey` is published in the observation but has no reader in `src/` (grep for `reportKey` finds only `observability.ts` and tests). Results/ranking read `runConfig.observabilityLevel` / `configuration.observability`, so the documented "group results by fidelity" mechanism is advisory metadata only.
- **F-01 (High):** `applyAgentObservability`'s date predicate is not limited to record-log keys; it treats any object with `day` as a current-day log record, stripping scheduled and forecast-adjacent data from reads.
- **F-03 (High):** `noisy` read-tool projection only rescales camelCase keys in `NOISY_NUMERIC_KEYS`; read-tool payloads using other names (`soil.waterMm`) stay raw.
- **F-05 (Medium):** `MISSING_RECORD_KEYS` includes `sensors` and `events`, so static catalogue blocks get thinned as if they were farm state.

## Fixes

- Scope the delayed date predicate to record-log keys/records (`notices`, `postings`, `events`, `transcript`, or records carrying an explicit `recordedDay`/`createdDay`) and add a separate test asserting scheduled `day` fields (`upcomingRent`, elevator `slots`, duty `rows`) survive `delayed`.
- Drive read-tool noise from a shared field-alias table (or `noisyScalars` with explicit exclusions) so `soil.waterMm` and `soilWaterMm` use the same quantity rule.
- Exclude `catalogue` and other static-reference containers from `MISSING_RECORD_KEYS`.
- Either consume `reportKey` in result/board grouping or remove/relabel the promise in `lat.md/providers.md`.
