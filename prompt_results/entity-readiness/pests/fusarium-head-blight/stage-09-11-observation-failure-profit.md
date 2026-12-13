# Stages 9-11 - Observation, failure modes, profit and repeatability

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Economics below are source arithmetic only.

## Stage 9 - Observation and alerts

| Surface | Evidence | What it discloses |
|---|---|---|
| `scout_field` | `field-work.ts:955-1024` | Current pressure components (noisy), `pestQuality`, `expectedLossPct`, resistance and limit, active beneficial releases, weed ladder, `advice`, and `epidemiology` with `advisoryOnly: true`, `actionThreshold`, `economicThreshold`, treatment decision and a bounded forecast or `forecastUnavailableReason` |
| Epidemiology block | `field-work-advisory.ts:257-287` | Profile id/name/kind, accumulated degree days, degree-day share, today's degree days, leaf-wetness hours, `pressureSource` (`persisted_infection` vs `degree_day`) |
| Threshold alert | `pestObservationAlerts` (`pests.ts:634`), wired at `observe-views.ts:4426` | Above-threshold scouting read with `severity` and `enablingTool: spray_field`; message names `scout_field then spray_field` |
| Leaf-wetness alert | `observe-alerts.ts:1275-1283` | At `infectionPressure >= 0.5`, names `get_spray_stop_status` as enabling tool |
| Barley fungicide window | `CROP_SPRAY_WINDOWS.barley` (`pests.ts:1262`), `cropSprayWindowAlert` (`pests.ts:1294`), wired `observe-alerts.ts:1321-1328` | Window start, deadline day, pressure, action pressure, cost, enabling tool `spray_field` |
| Winter-wheat window | none | FB-2: hidden prerequisite |
| Field observation | `observe-views.ts:3244-3249` publishes `leafWetnessHours`/`infectionPressure`; `explain` marks the fusarium degree-day band `advisoryOnly: true` (`observe-views.ts:2692-2714`) | Pressure visible; band labelled advisory |

The `crop:infection` alert's enabling tool is `get_spray_stop_status`, while the pest threshold alert names `spray_field`; the two alerts do not contradict each other, but only the barley spray-window alert names a deadline.

## Stage 10 - Failure modes and recovery

| Scenario | Evidence | Rejection specificity and recovery |
|---|---|---|
| Out-of-stage pest | `profileForCropState` stage gate (`pests.ts:547-553`); pressure zeroed `agronomy.ts:948-958` | Specific: scout card omits `epidemiology`; no state harmed; re-scout or wait for flowering |
| Insufficient cash for treatment | `createSprayWorkOrder` inventory check (`registry-work-orders.ts:1990-2012`) | `QUEUED` with `requestedL`, `availableL`, `missingL`, `reason: INSUFFICIENT_INVENTORY`, `enablingTool: order_input`; no order minted |
| Blocked label/PHI window | `LABEL_VIOLATION` with per-reason blocks (`registry-work-orders.ts:2040-2084`); PHI at harvest downgrades to `sample` and records a violation (`crop-completion-harvest.ts:646-667`) | Specific and bounded; recover by waiting out the interval |
| Weather-washed spray | `RAINFAST` (and wind/inversion) cuts (`work-order-label-checks.ts:276-302`); standard mode books a priced violation and cuts efficacy (`crop-operations.ts:1072-1080`) | Specific; strict mode refuses before chemical is consumed |
| Untreated outbreak | `fusariumTimingAdjustment` sample grade (`crop-quality.ts:1983-1988`); barley `fusariumRejected` -> feed (`crop-completion-harvest.ts:975-979`); DON refusal at outlet (`crop-quality.ts:2316-2324`) | Consequence is explicit; recovery is next season or a saved lot |
| Caller-forged efficacy | No efficacy argument on `spray_field`; efficacy is state-derived (`sprayEfficacyForField`, setup, drift, scouting, sub-label) (`crop-operations.ts:1005-1078`) | Not possible |
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:439-459`, `application-constraints.ts` `DUPLICATE_SPRAY`) | Specific; enabling tool `spray_field` with reason |
| Rejected spray keeping side effects | `createSprayWorkOrder` runs `applySprayLabelChecks` (which records violations) before `createOperationWorkOrder`; if the order is then refused, the flagged state is returned (`registry-work-orders.ts:2087-2136`) | LOW: a refused spray can leave recorded label violations without a booked pass |

## Stage 11 - Profit, invariants and repeatability

- **Treatment cost:** the published 2,400¢/acre is advisory; the real charge is product inventory value (`fungicide-generic` 4,100¢/L) plus machinery fuel/wear and labour (NEW-02). The two numbers do not reconcile, so the alert's payback estimate is optimistic relative to the actual pass.
- **Saved versus taken:** at pressure >= 0.5 an unsprayed stand loses 30-40% of lot value (FB-3) and may be refused at the outlet (DON); a head-timed spray earns at most +5% value factor (`crop-quality.ts:1977-1981`) and prevents the `sample` grade.
- **Resistance carryover:** persisted per-mode map across seasons (`agronomy.ts:633-672`), bounded by invariant (`invariants.ts:645-648`).
- **Invariants:** `assertStateInvariants` (`invariants.ts:121`) includes the resistance bounds; no fusarium-specific invariant is missing.
- **Repeatability in 365 days:** barley can be planted, scouted, sprayed and harvested within the horizon. Winter wheat cannot be harvested at all in 365 days (`run-config.ts:103-105`, `HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730`; planting discloses `requiresMultiYear: true`, `registry-work-order-planting.ts:1665-1701`), so half the entity is not exercisable in the persona's horizon.
- **Technical support:** partial (see README). **Economic viability: not verifiable** without a fixed-seed run; neither generic reference profitability nor one seed would establish entity profitability.
