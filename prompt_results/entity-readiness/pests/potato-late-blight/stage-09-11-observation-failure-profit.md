# Stages 9-11 - Observation, failure modes, profit and repeatability (potato late blight)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 9 - Observation and alerts

| Surface | Evidence | What it discloses |
|---|---|---|
| `scout_field` | `field-work.ts:955-1024` | Noisy `blightPressure` with `blightPressureSource: 'blight_cure_model'` (`:891-900`, `:967-969`), pest quality, expected loss, resistance, beneficial releases, `epidemiology` (profile id, degree days, wetness hours, action/economic threshold, forecast or `forecastUnavailableReason`), `advice` |
| Potato spray window | `CROP_SPRAY_WINDOWS.potato` (`pests.ts:1271-1281`), `cropSprayWindowAlert` (`:1294`), wired `observe-alerts.ts:1316-1328` | Window start, deadline day, pressure, action pressure 0.3, cost 4,200, enabling tool `spray_field` |
| Leaf-wetness alert | `observe-alerts.ts:1275-1283` at infection pressure >= 0.5 | Enabling tool `get_spray_stop_status` |
| Threshold alert | `pestObservationAlerts` (`pests.ts:634`, wired `observe-views.ts:4426`) | Above-threshold scouting read with `spray_field`; threshold mispriced (PB-4) |
| Forward grade | `potatoFieldCureForecast` (`crop-quality.ts:218-245`) published in the field view (`observe-views.ts:2903`) | Predicted grade, grade risk, curing days, storability, reason |

The two pressure readings (profile-based infection and the cure model) are both visible, but the alert card does not state that they are different authorities (PB-1).

## Stage 10 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Out-of-stage pest | `profileForCropState` stage gate (`pests.ts:547-553`); pressure zeroed (`agronomy.ts:948-958`) | Specific; wait for a susceptible stage |
| Insufficient cash for treatment | Inventory check `registry-work-orders.ts:1990-2012` | `QUEUED` with `missingL` and `enablingTool: order_input`; no order minted |
| Blocked label/PHI | `LABEL_VIOLATION` blocks (`registry-work-orders.ts:2040-2084`); PHI at harvest downgrades to `sample` (`crop-completion-harvest.ts:646-667`) | Specific; recover by waiting |
| Weather-washed spray | `RAINFAST`/wind/inversion cuts (`work-order-label-checks.ts:276-302`) | Strict mode refuses before chemistry; standard books a priced violation |
| Untreated outbreak | `sample` grade and 0.6 value factor (`crop-quality.ts:2027-2033`), cure grade `sample` (`:180-185`), storage rot (`:166-177`) | Consequence explicit |
| Caller-forged efficacy | No efficacy argument; state-derived (`crop-operations.ts:1005-1078`) | Not possible |
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:439-459`) | Specific |
| Full bin at harvest | `BIN_FULL` queues the order, stand intact (`crop-completion-harvest.ts:474-499`) | Recoverable via `sell_grain`/`build_structure` |

## Stage 11 - Profit, invariants, repeatability

- **Cost:** profile 4,200¢/acre vs actual product charge up to 5,760¢ (`fungicide-blight`) or 4,100¢ (`fungicide-generic`) plus machinery (NEW-A).
- **Saved versus taken:** unsprayed at blight >= 0.55 loses 40% of value and a `sample` grade; a window spray keeps `US No. 2`/`US No. 1` and a 0.9-1.0 value factor (`crop-quality.ts:2021-2033`).
- **Resistance carryover:** per-mode map persists across seasons (`agronomy.ts:633-672`); invariant-bounded (`invariants.ts:645-648`).
- **Multi-season memory beyond resistance:** `potatoBlightPressure` rotation term uses prior potato seasons (`crop-quality.ts:93-96`), and `refinedRotationQualityFactor` charges a 3-year potato interval (`ROTATION_INTERVAL_YEARS`), so a second potato season is harder.
- **Invariants:** `assertStateInvariants` (`invariants.ts:121`) covers chemical state and lot bounds; no potato-specific invariant gap found.
- **365-day repeatability:** potato fits one season in the horizon; a second season needs a second year (not available in a 365-day scored run, so "repeat a second season" is not runtime-checkable here).
- **Technical support:** partial. **Economic viability: not verifiable** without a fixed-seed run.
