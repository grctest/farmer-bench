# Verification - fidelity-level farmer

## What was verified

- `applyObservability` has live callers in `providers/prompt.ts:530` and `runner/dispatcher-transcript.ts:91`; `applyAgentObservability` in `dispatcher-transcript.ts:72` and `runner/play.ts:179`.
- Both are pure value transforms with no `FarmState` parameter and are applied only to read-only tool output.
- `full` short-circuits to the input at `observability.ts:190` and `:353`.
- Noisy perturbs field/herd values, preserving ids and main counts.
- Delayed filters notices by strict earlier-day and keeps only expired alerts in the main observation.
- Missing republishes the four main counts in the main observation, but the generalized projection deliberately leaves sibling totals stale (`:453-461`).
- `missing` is mapped to `full` in `runner/scenario-library.ts:789-792`.

## What was not verified

- No `--seed 1` dispatcher run, no model provider, no test/check chain (runtime "not re-probed").
- Behavioural/economic consequence of each fidelity on agent decisions over 365 days.
- Whether any real read tool currently returns current-day records under a non-`CURRENT_DAY_KEYS` container (F-10-02 is proven from the projection logic, not from a specific tool payload).

## Queries used

- `grep boundToolResultData|observationWithSessionContext|applyAgentObservability|applyObservability|MAX_TOOL_RESULT_BYTES` over `src/farmbench`
- `grep observability` over `runner/dispatcher.ts`
- `grep name: 'get_observation'` in `tools/registry/observe.ts`
- reads of `runner/observability.ts` (whole), `providers/prompt.ts:480-940`, `runner/dispatcher-transcript.ts` (whole)

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 365-day probe outcome |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
