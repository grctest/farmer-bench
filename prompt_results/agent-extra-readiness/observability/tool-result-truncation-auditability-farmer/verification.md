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
