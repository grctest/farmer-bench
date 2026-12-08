# Verification - tool-result-truncation-auditability farmer

## What was verified

- `boundToolResultData` is called on every dispatched result, after projection (`runner/dispatcher.ts:962-968`).
- `estimateJsonBytes` over-counts every JSON value class and bails at `limit + 1` for cycles/BigInt (`dispatcher-transcript.ts:125-166`).
- The truncated envelope carries `truncated`, `bytes`, `limit`, `digest` (`canonicalHash`), optional `critical`, `preview` (`:277-287`).
- `canonicalHash` is deterministic and version-domain-separated (`core/canonical.ts:48-64`).
- `MAX_TOOL_RESULT_BYTES = 512 KiB`, preview 2,000, critical 1,200 (`runner/limits.ts:21-28`).
- `cachedObservation` is identity-keyed with a bounded FIFO (`engine/observe.ts:698-757`); `applyAgentObservability` is a pure projection (`runner/observability.ts:342-468`).

## What was not verified

- No `--seed 1` field-zone read captured, no dispatcher probe, no test/check chain (runtime "not re-probed").
- That any real tool currently returns an array-rooted or cyclic oversized payload (F-13-01/05 are proven from the code path, not from a live payload).
- End-to-end digest verification on a real artifact (would need the original object).

## Queries used

- `grep boundToolResultData|observationWithSessionContext|applyAgentObservability|applyObservability|MAX_TOOL_RESULT_BYTES` over `src/farmbench`
- `grep transcript\.json|contextDegraded|degraded` over `src/farmbench`
- reads of `runner/dispatcher-transcript.ts` (whole), `runner/limits.ts` (whole), `runner/observability.ts` (whole), `core/canonical.ts` (whole), `runner/dispatcher.ts:940-984`, `engine/observe.ts:698-757`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | field-zone read outcome |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

### Re-verified against current source

- `runner/dispatcher-transcript.ts` whole file: estimator (`:125-166`), critical extractor (`:192-249`), bounding and digest (`:253-288`).
- `runner/limits.ts:21-28` (512 KiB cap, 2,000-char preview, 1,200-char critical).
- `core/canonical.ts:56-64,84-197` (canonicalHash and its rejection rules).
- `runner/dispatcher.ts:930-985` (projection -> bounding -> idempotency) and `:1455-1474` (handler try/catch scope).
- `providers/prompt.ts:482,490-618,630-668,735-751,860-868` (body cache, key, transcript rendering, trim re-renders).
- `engine/observe.ts:698-757` (identity-keyed observation cache) and `engine/observe-views.ts:3581-3591,4105-4112` (transcript in the observation).
- `engine/observe.ts:1448-1460,1926-2065` (notices with enabling tools, work orders, fields, finance).

### Not re-verified

- No dispatcher probe or oversized payload was captured, so NEW-01's reachability (a real payload containing `undefined` or another non-canonical value) is unproven; F-13-01/05 remain code-path proofs as before.
- End-to-end digest verification against a real artifact (would need the original object).

### Queries used

- `grep boundToolResultData|estimateJsonBytes|decisionCriticalPreview|MAX_TOOL_RESULT` over `src/farmbench`
- `grep canonicalHash|canonicalStringify` over `src/farmbench/core/canonical.ts`
- `grep todayTranscript|OBSERVATION_BODY_CACHE|observationCacheKey` over `src/farmbench/providers/prompt.ts`
- `grep transcript` over `src/farmbench/engine/observe.ts` / `observe-views.ts`
- reads: `runner/dispatcher-transcript.ts`, `runner/limits.ts`, `core/canonical.ts`, `providers/prompt.ts:490-938`, `engine/observe.ts:690-764,1448-1460,1926-2065`, `engine/observe-views.ts:3575-3594,4105-4119`, `runner/dispatcher.ts:880-985,1425-1535`, `lat.md/runner-internals.md:39-45`.

### Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all enhanced findings (F-13-01..06, NEW-01 code path) and stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | field-zone read outcome |

NEW-01 reachability is the only claim that needs runtime evidence.
