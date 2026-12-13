# Soybean (`soybean`) - individual-entity readiness audit

- **Entity:** `soybean` field crop, display name `Soybeans`.
- **Prompt:** `prompts/plan-prompt/crops-03-soybean.md`.
- **Evidence base:** source-only. Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite, dispatcher probe or model provider was executed (run rules forbid them). Audit context recorded for a future probe: seed `farmbench`, ruleset `standard`, opening scenario `buildStartingState(catalog)` (40-acre leased field, single spatial mode with two opening zones), horizon 365 days.
- **Authoritative source:** current `/workspace/farmer-bench` tree; catalog JSON under `src/farmbench/catalog/data/`.

## Overall verdict

**Partially functional.**

Soybean is a genuine catalog entity and most of the whole-field loop is wired: 10/30 C GDD basis with 1,200 C-days, 140,000 seeds/ac at a 0.875 stand, the 0.85/0.5/1.1 Ky curve, calibrated EMC and the 0.5 bu/ac-per-point shatter rule, combine loss and grade, nutrient export, the 40 lb/ac legume N credit, the +2% legume rotation quality, Night storage rot and state-priced sale outlets. The gaps are concentrated where the advertised biology is only partly live (no soil-N suppression of soybean fixation), where a published bound is not enforced (70 bu/ac ceiling, harvest window), and where the default zoned path is a reduced model (no seedbed/down-force/soil-class pricing, no soybean shatter).

## Results

**Technical support - partially supported.** All 13 stages have a live implementation on at least one path. Identity, storage, unsellable-output gating and sale outlets are strong. The zoned path that runs in the single mode is thinner than the whole-field path, and two advertised soybean-specific behaviours (fixation suppression, specialty composition) are absent.

**Economic result - not established.** No fixed-seed run was performed. Source arithmetic on 40 acres: ceiling revenue is 40 x 70 bu/ac x 1,150c = $32,200; purchased `seed-soybean` at 1c/seed x 140,000 seeds/ac is $1,400/ac ($56,000 for 40 ac), i.e. 1.74x the ceiling gross revenue. The default plant path instead charges the catalog variety cost ($62-66/ac) or a 10% provisional share, so the seed SKU is a trap rather than the only path. Neither generic reference profitability nor one seed establishes profitability.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, guide/status, two soybean programmes |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - whole-field soil/pH/trafficability live; `plantZone` hardcodes `soilClassMultiplier: 1` |
| 03 Nutrition | Partially functional | [stage-03](stage-03-nutrition.md) - beta uptake, Liebig sufficiency, export and 40 lb credit live; no soil-N suppression of fixation |
| 04 Weather and climate | Partially functional | [stage-04](stage-04-weather-and-climate.md) - Celsius GDD, Ky, heat/hail/frost/disease/EMC/pollination live; soybean drydown rate is not calibrated |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - seedbed/down-force live whole-field, absent in `plantZone`; no-till refusal live |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - calibrated window, 10 C gate and day-166 RMA deadline live; harvest window advisory |
| 07 Growth and monitoring | Fully functional | [stage-07](stage-07-growth-and-monitoring.md) - `advanceCropStandTick` is the live authority on both paths |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - EMC/drydown/shatter/delay live whole-field; zoned harvest omits soybean shatter |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - header/combine/grade/lot live; 70 bu/ac ceiling not a hard bound |
| 10 Sale economics by grade | Partially functional | [stage-10](stage-10-sale-economics.md) - one quote authority, caller prices ignored, all four channels present; programme scope vacuous |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, mixing, heating, mycotoxin, grade ageing, bin entry, dry-matter-conserving drying |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, 0.8 fallback, zero-pay refusals, replay keys |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation memory durable; economic result not established |

## Top findings

| ID | Severity | Title |
|---|---|---|
| SBA-01 | High | `seed-soybean` integer-cent floor prices seed above maximum gross revenue |
| SBA-02 | Medium | Soybean N fixation is never suppressed by abundant soil N |
| SBA-03 | Medium | The 70 bu/ac catalog ceiling is a potential baseline, not a bound |
| SBA-04 | Medium | Zoned harvest omits the calibrated soybean shatter rule |
| SBA-05 | Medium | Soybean harvest window is advisory only |
| SBA-06 | Medium | High-oleic soybean premium has identity gates but no oil/composition test |
| SBA-07 | Medium | Soybean programme crop scope is vacuous (`allowedCropIds` absent) |
| SBA-08 | Low | Published variety GDD targets are clamped away from the guide value |
| SBA-09 | Low | `cropCoefficient` ignores `cropId`; every crop shares one ET band table |
| SBA-10 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
