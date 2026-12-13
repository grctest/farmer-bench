# Winter wheat (`winter_wheat`) - individual-entity readiness audit

- **Entity:** `winter_wheat` field crop, display name `Winter wheat`.
- **Prompt:** `prompts/plan-prompt/crops-04-winter-wheat.md`.
- **Evidence base:** source-only. Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite, dispatcher probe or model provider was executed (run rules forbid them). Audit context recorded for a future probe: seed `farmbench`, ruleset `standard`, opening scenario `buildStartingState(catalog)` (40-acre leased field, two opening zones), horizon 365 days for the default and 730 days for the cross-year path.
- **Authoritative source:** current `/workspace/farmer-bench` tree; catalog JSON under `src/farmbench/catalog/data/`.

## Overall verdict

**Partially functional.**

Winter wheat is a real catalog entity with a genuine vernalization gate, the only long-day crop, a live small-grain N recommendation, live beta uptake/export, sprout-damage pricing, DON/mycotoxin grading, straw byproduct minting, Night storage rot and state-priced sale outlets. But the crop is defined with `year_offset = 1` and its whole-field harvest window check mis-computes the window end ordinal, and the default 365-day horizon cannot reach the harvest at all. The entity is therefore not end-to-end playable in the default benchmark horizon, and even a 730-day whole-field harvest is blocked by the ordinal bug (the zoned path bypasses the window instead).

## Results

**Technical support - partially supported.** The autumn establishment, vernalization, growth, storage and sale systems are implemented and cross the Day-365 boundary in persisted state. The harvest completion of the whole-field path is blocked by the window arithmetic; the zoned path can complete but ignores the window. Identity/vernalization/N/storage/unsellable stages are strong.

**Economic result - not established.** No run was performed. Source arithmetic: 80 bu/ac x 600c = $480/ac ceiling; `seed-winter_wheat` at 1c/seed x 1,350,000 seeds/ac = $13,500/ac, 28x the ceiling. The default plant path charges the catalog variety cost ($38/ac) or a 10% provisional share, so the SKU is a trap, not the only path.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, vernalization flag, year-offset disclosed |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - soil/pH/trafficability/rotation live; `plantZone` hardcodes `soilClassMultiplier: 1` |
| 03 Nutrition | Fully functional | [stage-03](stage-03-nutrition.md) - 90 lb/ac small-grain recommendation, beta uptake, export, denitrification |
| 04 Weather and climate | Fully functional | [stage-04](stage-04-weather-and-climate.md) - vernalization + photoperiod + Ky + heat/hail/frost/disease + Fusarium timing |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - whole-field seedbed/down-force; absent in `plantZone`; no-till refusal live |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - autumn window and day-290 deadline live; cross-year harvest is not in the default horizon |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - stand persists across Day-365; harvest lies beyond it |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - sprout/DON/moisture live; whole-field window arithmetic is wrong |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - combine/header/lot/straw live; 80 bu/ac ceiling not bound |
| 10 Sale economics by grade | Partially functional | [stage-10](stage-10-sale-economics.md) - all four channels, one quote authority; no protein/milling grade |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, mixing, heating, mycotoxin/DON, grade ageing, bin entry |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, 0.8 fallback, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - bookkeeping spans two years; no run, economic result not established |

## Top findings

| ID | Severity | Title |
|---|---|---|
| WW-01 | Critical | `year_offset: 1` harvest is unreachable in the default 365-day horizon while planting is allowed |
| WW-02 | High | `seed-winter_wheat` integer-cent floor prices seed 28x above maximum gross revenue |
| WW-03 | High | Whole-field harvest window end ordinal omits the 365-day year offset, so even a 730-day harvest is refused |
| WW-04 | Medium | Zoned winter-wheat harvest ignores the catalog harvest window (readiness = mature only) |
| WW-05 | Medium | The 80 bu/ac catalog ceiling is a potential baseline, not a bound |
| WW-06 | Medium | No winter-wheat Fusarium spray window/alert (`CROP_SPRAY_WINDOWS` covers barley, not wheat) |
| WW-07 | Medium | No protein/milling grade for winter wheat |
| WW-08 | Medium | Zoned planting ignores soil class (`soilClassMultiplier: 1`) |
| WW-09 | Medium | Zoned planting skips seedbed and down-force establishment pricing |
| WW-10 | Low | `cropCoefficient` ignores `cropId` |
| WW-11 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |
| WW-12 | Low | Harvest refusal names `end_day` as the enabling tool; it cannot extend the horizon |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
