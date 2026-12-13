# Sorghum (`sorghum`) - individual-entity readiness audit

- **Entity:** `sorghum` field crop, display name `Sorghum (millet)`.
- **Prompt:** `prompts/plan-prompt/crops-06-sorghum.md`.
- **Evidence base:** source-only. Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite, dispatcher probe or model provider was executed. Audit context recorded for a future probe: seed `farmbench`, ruleset `standard`, opening scenario `buildStartingState(catalog)` (40-acre leased field, two opening zones), horizon 365 days.
- **Authoritative source:** current `/workspace/farmer-bench` tree; catalog JSON under `src/farmbench/catalog/data/`.

## Overall verdict

**Partially functional.**

Sorghum is a genuine catalog entity with a 10/38 C, 1,300 C-day basis, 70,000 seeds/ac, a 56 lb/bu handling profile, a live 100 lb/ac small-grain N recommendation, an explicit and deliberately shallow water-stress Ky (0.65 overall, flatter than corn's 1.3), a 38 C flowering-heat ceiling, drought-tolerant trait wiring, combine/header grading (the corn header lists sorghum), Night storage rot and state-priced spot settlement. The gaps are marketing breadth (only the elevator spot lists sorghum), the per-seed seed price, an unbound yield ceiling, an advisory-only harvest window, and reduced zoned planting. No critical blocker was found on the whole-field path.

## Results

**Technical support - partially supported.** All 13 stages have a live implementation. Identity, nutrition, weather, growth, storage and unsellable-output stages are strong. Sale economics is thin because three advertised channels do not exist for this crop, and the default zoned path is a reduced planting model.

**Economic result - not established.** No run was performed. Source arithmetic: 110 bu/ac x 450c = $495/ac ceiling; `seed-sorghum` at 1c/seed x 70,000 = $700/ac, 1.41x the ceiling. The variety flat cost is $70/ac and the provisional seed share is 10% of gross, so the SKU is a trap rather than the only path.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 70,000 seeds/ac, 56 lb/bu profile, ip programme |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - soil/pH/trafficability/rotation live; `plantZone` hardcodes `soilClassMultiplier: 1` |
| 03 Nutrition | Fully functional | [stage-03](stage-03-nutrition.md) - 100 lb/ac recommendation, beta uptake, export, denitrification |
| 04 Weather and climate | Fully functional | [stage-04](stage-04-weather-and-climate.md) - 38 C ceiling, explicit Ky 0.65 (flatter than corn), heat/hail/frost/disease |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - whole-field seedbed/down-force; absent in `plantZone`; corn header covers sorghum |
| 06 Planting calendar | Fully functional | [stage-06](stage-06-planting-calendar.md) - May 15 - Jul 5, May 25 - Jun 20 optimum, 12 C gate, day-170 deadline |
| 07 Growth and monitoring | Fully functional | [stage-07](stage-07-growth-and-monitoring.md) - `advanceCropStandTick` live on both paths |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - moisture/shatter/lodging live; Sep 15 - Oct 31 window advisory |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - header/combine/grade live; 110 bu/ac ceiling not bound |
| 10 Sale economics by grade | Partially functional | [stage-10](stage-10-sale-economics.md) - spot only; `ip_sorghum` scope vacuous |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, mixing, heating, mycotoxin, grade ageing, bin entry |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - memory durable; economic result not established |

## Top findings

| ID | Severity | Title |
|---|---|---|
| SG-01 | Medium | Three of the four advertised sorghum sale channels are absent (only the elevator spot lists sorghum) |
| SG-02 | Medium | `seed-sorghum` integer-cent floor prices seed above maximum gross revenue |
| SG-03 | Medium | The 110 bu/ac catalog ceiling is a potential baseline, not a bound |
| SG-04 | Medium | Sorghum harvest window is advisory only |
| SG-05 | Medium | Zoned planting ignores soil class |
| SG-06 | Medium | Zoned planting skips seedbed and down-force establishment pricing |
| SG-07 | Medium | `ip_sorghum` has no `allowedCropIds`, so crop scope is vacuous |
| SG-08 | Low | Uptake baseline target (120 bu/ac) exceeds the catalog ceiling (110 bu/ac) |
| SG-09 | Low | `cropCoefficient` ignores `cropId` |
| SG-10 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
