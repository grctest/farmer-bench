# Stage 6 - Label gates

**Verdict: Effective in source at booking and activation; the threshold decision itself is only re-checked at booking (shared with the IPM audit).**

Spray booking runs window, drift, threshold/resistance, rate, duplicate-product and label checks; activation re-runs standard label, REI, buffer and weather blocks and binds machine and operator. A supervisor REI override is priced with a real consequence record instead of clearing the gate.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `spray_field` | `field-work.ts:380-470` | source-verified |
| Exposed | `activate_work_order` | `scheduler.ts:372-445` | source-verified |
| Executed | booking label checks | `createSprayWorkOrder` (`registry-work-orders.ts:2065-2100`) | source-verified |
| Executed | activation label checks | `checkStandardSprayBlocks` (`registry-work-order-activation.ts:725`), `applySprayLabelChecks` (`work-order-label-checks.ts:91`) | source-verified |
| Effective | single label gate | `checkApplicationLabel` (`application-constraints.ts`) from `CROP_PROTECTION_LABELS` |
| Effective | crop/stage ladder | `stageAllowed`, `CROP_STAGE_LADDER` | source-verified |
| Effective | rate ceiling | `LABEL_RATE_EXCEEDED` (`field-work.ts:421-433`), `labelRateExceeded` |
| Effective | drift/buffer/wind | `sprayDriftDecision`, `bufferMet`, `DRIFT_MIN_WIND_MPH = 5` | source-verified |
| Effective | REI | `reiUntilTickFromHours`; override modes `REI_OVERRIDE_MODES` (`foundation-seams.ts`) |
| Effective | override consequence | `reiOverrideConsequence` (`application-constraints.ts:1422-1436`) called at `registry-work-order-activation.ts:776` and `crop-interventions.ts:478-485` |
| Observable | rejection codes and enabling tools | `LABEL_VIOLATION_CODE`, `DUPLICATE_SPRAY`, `ENABLING_TOOL_REQUIRED` |
| Recoverable | non-destructive rejection | gate runs before order creation or activation mutation | source-verified |
| Repeatable | same product duplicate per field/day refused | `duplicateSprayForField` (`field-work.ts:434-454`) |
| Runtime | a spray cycle | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Caller stage cannot bypass label stage checks | field stage recorded from state in `createSprayWorkOrder` (`lat.md`; source at `registry-work-orders.ts`) | source-verified |
| REI override is not a free boolean | `REI_OVERRIDE_MODES` admits `blocked`/`supervisor_override`; consequence logs illness, fatigue, morale (`application-constraints.ts:1428-1435`) | source-verified |
| Duplicate same-product pass refused | `DUPLICATE_SPRAY` (`field-work.ts:434-454`) | source-verified |
| Resistance limit refuses another pass | `RESISTANCE_LIMIT` (`field-work-resistance.ts:262-269`) | source-verified |
| Threshold gate is booking-only | sole caller `field-work.ts:417` | source-verified |

## Gaps

- The stale-threshold concern (booking-only gate) is reported once in the IPM audit as IPM-01; it applies here identically because this persona resumes paused spray orders too.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
