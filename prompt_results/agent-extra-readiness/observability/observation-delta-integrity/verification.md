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

## Enhancement pass

- **Re-verified (source-verified)**: `observationDelta` day reset (`engine/observe.ts:3559-3565`); finance delta incl. NAV guard (`:3567-3590`); `changes` key set (`:3592-3609`) and `ObservationDelta.changes` (`:2545-2554`); notice count/drop fields (`:3623-3635`); `noticeCount` vs capped slice (`:3255,3257`; `observe-views.ts:26,3538-3542`); NAV population (`:3271-3273`); `optionalChanges`/`recordChanges` (`observe-alerts.ts:2454-2483`); delta baseline and call site (`runner/dispatcher-transcript.ts:95-97`); projection key and draws (`runner/observability.ts:87-95,98-117,152-160`).
- **Corrected**: none. **Invalidated**: none. **New**: NEW-01 (delta compares projected views, so noisy/missing churn appears as record changes).
- **Could not be verified**: before/after numbers for a concrete action; economic value of delta mode; which tools would exercise the gaps. Runtime not re-probed.
- **Queries used**: reads of `engine/observe.ts:2050-2079,2520-2589,3265-3279,3550-3652`, `engine/observe-alerts.ts:2448-2492`, `runner/dispatcher-transcript.ts:45-98`; `grep navCents` over `engine/observe.ts`; `grep interface FinanceObservation|readonly finance:` and `readonly opportunities|readonly cashFlow` over `engine/observe.ts`; `grep optionalChanges` over `engine/observe-alerts.ts`.
- **Evidence-class summary**: source-verified for all re-checks and the new finding; 0 committed-artifact; 0 runtime-probed; historical for the 365-day probe outcome.
- **Cross-report collision**: NEW-01's root-cause fix (stable projection draws) overlaps fidelity-level-farmer F-10-01/F-10-02; the non-colliding interim fix is to refuse delta under non-full levels.
