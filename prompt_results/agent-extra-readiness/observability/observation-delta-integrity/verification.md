# Verification - observation-delta-integrity farmer

## What was verified

- `get_observation` is registered (`tools/registry/observe.ts:315`).
- `mode: 'delta'` is parsed (`runner/dispatcher-transcript.ts:49-55`) and routed (`dispatcher.ts:962-968`).
- `observationDelta` is called at `dispatcher-transcript.ts:97` - a live caller in `src/`, not just tests.
- Work-order count and changes share one source (`observe.ts:3254,3595,3618-3622`).
- `noticeCount` uses the full notice list while `changes.notices` uses the 100-cap slice; `noticesDropped`/`noticesDroppedDelta` are published (`observe.ts:3255,3623-3635`; `observe-views.ts:26,3542`).
- Finance deltas are exact differences and there is no `navCents ?? 0` fallback in `observe.ts` (the only such expression is `competitor-arena.ts:299`).
- A day change returns the full view (`observe.ts:3561-3564`).

## What was not verified

- No `--seed 1` dispatcher probe, no model provider, no test/check chain (runtime "not re-probed"); the before/after numbers for a concrete action are not shown.
- Economic value of delta mode over 365 days.
- Which specific tools return payloads that would exercise the missing-fidelity / delta gaps.

## Queries used

- `grep export function (buildObservation|observationDelta|...)|interface ObservationDelta|navCents \?\? 0` in `engine/observe.ts`
- `grep noticeCount|workOrderCount|noticesDropped|navCents` in `engine/observe.ts` and `engine/observe-views.ts`
- `grep boundToolResultData|observationWithSessionContext|...` over `src/farmbench`
- reads of `engine/observe.ts:2500-2629,2920-3079,3245-3284,3500-3652`, `runner/dispatcher-transcript.ts`, `runner/dispatcher.ts:940-984`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 365-day probe outcome |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
