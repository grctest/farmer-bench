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

## Enhancement pass

- **Re-verified (source-verified)**: `applyObservability`/`applyAgentObservability` signatures and `full` short-circuits (`runner/observability.ts:185-190,342-353`); missing filter and root note (`:397-408,453-461`); main missing branch counts (`:242-274`); delayed branch (`:213-240`); `CURRENT_DAY_KEYS`/`withoutCurrentDay` (`:282-289,470-504`); `MISSING_RECORD_KEYS` (`:292-315`); live callers (`providers/prompt.ts:530`; `runner/dispatcher-transcript.ts:72,91`; `runner/play.ts:179`); read-only guard (`dispatcher-transcript.ts:69-70`); current-day transcript injection (`:26-43,83-94`); scenario mapping (`runner/scenario-library.ts:662-667,789-792`); `DAYS_PER_CROP_YEAR = 365` (`core/calendar.ts:12`); documented delayed/missing semantics (`lat.md/providers.md:43`).
- **Corrected**: none. **Invalidated**: none. **New**: NEW-01 (delayed keeps current-day `activity.transcript`), NEW-02 (hard-coded 365 instead of `DAYS_PER_CROP_YEAR`).
- **Could not be verified**: behavioural/economic effect of each level on agent decisions over 365 days; whether a real read tool returns current-day records under a non-`CURRENT_DAY_KEYS` container (F-10-02 remains proven from projection logic only). Runtime not re-probed.
- **Queries used**: `grep get_observation` over `tools/registry`; `grep applyAgentObservability|applyObservability|boundToolResultData|observationWithSessionContext` over `src/farmbench`; `grep missing` over `runner/scenario-library.ts`; `grep actionableNotices|noticesDropped` over `engine/observe.ts`; `grep observabilityLevel`/`observability` over `runner`; reads of `runner/observability.ts` (whole), `runner/dispatcher-transcript.ts:1-184`, `runner/dispatcher.ts:235-249,460-479,925-985`, `runner/scenario-library.ts:540-680,740-810`, `providers/prompt.ts:520-539`, `lat.md/providers.md`.
- **Evidence-class summary**: source-verified for all re-checks and new findings; 0 committed-artifact; 0 runtime-probed; historical for the 365-day probe outcome.
- **Stale-reference note (non-material)**: stage 7 cites `invokeTool` at `dispatcher.ts:961-984`; that range is inside `invokeToolInternal` (`:938`), while `invokeTool` is `:913-935`. The settlement-parity conclusion is unaffected.
