# Stage 7: Growth and monitoring

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_field_status`, `get_crop_guide`. |
| Exported schema | Field id; stand state read from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `phenology.ts#createCropStand`, `stageForGdd`, `advanceStandDayWithClimate`; `gddForDay`/`effectiveGddForDay`; `vernalizationProgress` (irrelevant), `photoperiodFactor`. |
| Engine mutation | Stand advances by GDD; `dailyQualityProduct` is stage-gated. |
| Scheduler / Night caller | `tick.ts#runTick` advances stand daily. |
| Persisted state / invariants | Crop stand state persists; invariant hub validates. |
| Observation / alert | `get_field_status` publishes population, stage, predicted flowering, water/N stress and next enabling tool. |
| Ledger / NAV settlement | No direct posting; stand drives later yield. |
| Exact source symbols | `phenology.ts#createCropStand#stageForGdd#advanceStandDayWithClimate`. |

## Stage-specific reality

Stages advance planted → emergence → vegetative → flowering → grain fill → mature with VE/V6/VT/R1/R6 markers through `createCropStand`/`gddForDay`/`stageForGdd`/`advanceStandDayWithClimate`. `dailyQualityProduct` is stage-gated and `get_field_status` publishes the monitoring surface an agent needs to see a lagging stand or approaching heat window.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Stand advances by GDD | `phenology.ts#createCropStand#stageForGdd` | source-verified | full |
| Stage-gated quality product | `dailyQualityProduct` | source-verified | full |
| Monitoring published | `get_field_status` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Growth and monitoring are fully wired and observable.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
