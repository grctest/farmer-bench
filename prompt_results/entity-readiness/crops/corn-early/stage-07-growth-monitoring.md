# Stage 7: Growth and monitoring

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_field_status`, `get_crop_guide`. |
| Exported schema | Field id; stand state from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `phenology.ts#createCropStand#stageForGdd#advanceStandDayWithClimate` with the 1,250-GDD requirement; `gddForDay`/`effectiveGddForDay`; `photoperiodFactor`; `vernalizationProgress` irrelevant. |
| Engine mutation | Stand advances by GDD with VE/V6/VT/R1/R6 markers shifted ~8 days earlier; `dailyQualityProduct` stage-gated. |
| Scheduler / Night caller | `tick.ts#runTick` advances stand daily. |
| Persisted state / invariants | Stand state persists; invariant hub validates. |
| Observation / alert | `get_field_status` publishes population, stage, predicted flowering, water/N stress and next enabling tool. |
| Ledger / NAV settlement | No direct posting; stand drives later yield. |
| Exact source symbols | `phenology.ts#createCropStand#stageForGdd#advanceStandDayWithClimate`; `corn_early.json:7`. |

## Stage-specific reality

Stages advance with the 1,250-GDD requirement rather than inheriting corn's 1,425; markers are ~8 days earlier, and `get_field_status` publishes the monitoring surface needed to see a lagging stand or heat window. `vernalizationProgress` is correctly irrelevant. An agent cannot see the frost-escape benefit numerically beyond GDD maturity (CE-04), but stage timing is published.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Stand advances with 1,250 GDD | `phenology.ts#createCropStand#stageForGdd`; `corn_early.json:7` | source-verified | full |
| Stage-gated quality | `dailyQualityProduct` | source-verified | full |
| Monitoring published | `get_field_status` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage (CE-04 is a disclosure Low recorded at stage 1).

## Stage verdict

Growth and monitoring are wired with the hybrid's own GDD maturity.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
