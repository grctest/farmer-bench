# Oats (`oats`) - individual-entity readiness audit

- **Entity:** `oats` field crop, display name `Oats`.
- **Prompt:** `prompts/plan-prompt/crops-05-oats.md`.
- **Evidence base:** source-only. Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite, dispatcher probe or model provider was executed. Audit context recorded for a future probe: seed `farmbench`, ruleset `standard`, opening scenario `buildStartingState(catalog)` (40-acre leased field, two opening zones), horizon 365 days.
- **Authoritative source:** current `/workspace/farmer-bench` tree; catalog JSON under `src/farmbench/catalog/data/`.

## Overall verdict

**Partially functional.**

Oats is a genuine catalog entity with its own 4.4/29 C, 1,100 C-day GDD basis, a 2.5 bu/ac seed rate correctly converted through the 32 lb/bu oat bushel weight, a live small-grain N recommendation, the small-grain Ky curve, crusting/replant triggers, combine/header grading, straw byproduct, Night storage rot, contract fallback and state-priced outlets. The gaps are marketing-channel coverage, unenforced programme documents, an unbound yield ceiling, an advisory-only harvest window, and reduced zoned planting. No critical blocker was found on the whole-field path.

## Results

**Technical support - partially supported.** All 13 stages have a live implementation. Identity, nutrition, weather, growth, storage and unsellable-output stages are strong. Management and sale economics are partial in the default zoned mode, and two advertised sale channels for oats do not exist in the market catalog.

**Economic result - not established.** No run was performed. Source arithmetic: 90 bu/ac x 400c = $360/ac ceiling; `seed-oats` at 45c/bu x 2.5 bu/ac = $1.125/ac, which is economically sane (unlike the per-seed crops). The remaining cost side (fertilizer, fuel, drying, freight) was not reconciled into a margin.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 32 lb/bu conversion, guide/status |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - soil/pH/trafficability/rotation live; `plantZone` hardcodes `soilClassMultiplier: 1` |
| 03 Nutrition | Fully functional | [stage-03](stage-03-nutrition.md) - 60 lb/ac small-grain recommendation, beta uptake, export, denitrification |
| 04 Weather and climate | Fully functional | [stage-04](stage-04-weather-and-climate.md) - 4.4 C base, small-grain Ky, heat/hail/frost/disease, Fahrenheit x1.8 |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - whole-field seedbed/down-force; absent in `plantZone`; no-till refusal live |
| 06 Planting calendar | Fully functional | [stage-06](stage-06-planting-calendar.md) - Mar 20 - Apr 25, Apr 1-15 optimum, 4 C gate, day-120 deadline |
| 07 Growth and monitoring | Fully functional | [stage-07](stage-07-growth-and-monitoring.md) - `advanceCropStandTick` live on both paths |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - moisture/shatter/lodging live; Jul 5-25 window advisory |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - header/combine/grade/straw live; 90 bu/ac ceiling not bound |
| 10 Sale economics by grade | Partially functional | [stage-10](stage-10-sale-economics.md) - spot + food hub only; food-grade moisture/TW records not gated |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, mixing, heating, mycotoxin, grade ageing, bin entry |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, 0.8 fallback, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - memory durable; economic result not established |

## Top findings

| ID | Severity | Title |
|---|---|---|
| OA-01 | Medium | Advertised oats channels (co-op contract, direct CSA) are absent from the market catalog |
| OA-02 | Medium | Food-grade oats moisture/test-weight documents are never checked at settlement |
| OA-03 | Medium | The 90 bu/ac catalog ceiling is a potential baseline, not a bound |
| OA-04 | Medium | Oats harvest window is advisory only |
| OA-05 | Medium | Zoned planting ignores soil class |
| OA-06 | Medium | Zoned planting skips seedbed and down-force establishment pricing |
| OA-07 | Low | Final planting day (120) falls after the catalog planting window ends (Apr 25) |
| OA-08 | Low | `cropCoefficient` ignores `cropId` |
| OA-09 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |
| OA-10 | Low | Uptake baseline target (100 bu/ac) exceeds the catalog ceiling (90 bu/ac) |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
