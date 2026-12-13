# Pumpkin (`pumpkin`) - individual-entity readiness audit

- **Entity:** the `pumpkin` field crop ("Pumpkins"), catalog handling class `produce`, lot unit `lb`.
- **Prompt:** `prompts/plan-prompt/crops-09-pumpkin.md`.
- **Evidence base:** source-only audit of the current `/workspace/farmer-bench` tree. Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing is runtime-probed. Recorded probe context for a future run: seed `farmbench`, ruleset `realism_v1`, canonical opening, horizon 365 days.
- **Units:** 1.5 lb/ac x 3,500 seeds/lb = 5,250 seeds/ac; x 0.85 stand = 4,462.5 plants/ac; 25,000 lb/ac ceiling x 4 c/lb = $1,000/ac gross at the ceiling; hand-harvest 3 crew / 8 h/ac / $120/ac (provisional).

## Overall verdict

**Partially functional.**

**Technical support - partially supported.** Catalog identity, produce handling, frost/chilling/rot holding, hand-harvest labour binding, produce grading, the specialty/direct outlets and the strict contract gate are wired. The main gaps: the default zoned growth path bypasses every daily quality channel (water, nutrient, pest, management, pollination), pumpkin has no calibrated water-stress Ky entry, no hive can be hired without an apiary, the 0.85 stand fraction is not priced, no RMA profile exists so insurance/prevented planting is unavailable, and the contract-status readout contradicts the strict sale gate.

**Economic result - not established.** No fixed-seed 365-day run was performed. The prompt's $1,000/ac full-yield figure is a catalog illustration; against the ~$600/ac contract reference, hand harvest ($120/ac), seed ($63/ac), N at 100 lb/ac, pollination ($125/ac for 20 hives at catalog hive value) and holding losses leave little margin. The scripted reference year is unprofitable on seeds 1-3 (committed artifact); no pumpkin profitability is inferred.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 5,250 seeds/ac, strong pollination, contract gate, produce profile |
| 02 Site and soil | Fully functional | [stage-02](stage-02-site-and-soil.md) - soil/pH/trafficability/rotation live; legume quality credit applies, no N credit |
| 03 Nutrition | Partially functional | [stage-03](stage-03-nutrition.md) - 100 lb/ac, beta uptake, fruit-set coupling; baseline target is 2x the ceiling (PUM-08) |
| 04 Weather and climate | Partially functional | [stage-04](stage-04-weather-and-climate.md) - GDD/heat/crusting/frost live; no Ky entry (PUM-03) |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - hand harvest bound; no hive-rental path (PUM-04) |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - window, replant trigger, day 160 live; no RMA profile (PUM-06); 12 C gate (PUM-10) |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - whole-field quality live; zoned stands skip quality (PUM-01) |
| 08 Harvest timing | Fully functional | [stage-08](stage-08-harvest-timing.md) - produce moisture, frost, holding state and 7-day read |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - hand harvest and produce grade; zoned harvest drops pollination (PUM-02) |
| 10 Sale economics | Partially functional | [stage-10](stage-10-sale-economics.md) - settled quote authority; contract readout vs strict gate (PUM-07) |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - 7-14 day holding, chilling below 10 C, rot reaches value/grade |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - strict contract gate, sample/chilled/rotted grades, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation durable; economics not established |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| PUM-01 | High | Zoned stand growth bypasses every daily quality channel on the default opening |
| PUM-02 | Medium | Zoned harvest settlement omits the pollination value factor and bee hazard |
| PUM-03 | Medium | No `WATER_STRESS_KY` entry for pumpkin: the calibrated ET-deficit path is absent |
| PUM-04 | Medium | No hive-rental path for a grower without an apiary; owned hives are not field-scoped |
| PUM-05 | Medium | Published 0.85 final-stand fraction is not applied to pumpkin yield |
| PUM-06 | Medium | No RMA crop profile, so pumpkin crop insurance and prevented planting are unavailable |
| PUM-07 | Medium | `contractSettlementMode` reports `spot_fallback` for a strict-gated crop whose sale is refused without a buyer |
| PUM-08 | Medium | Nutrient uptake baseline targets 50,000 lb/ac, twice the 25,000 lb/ac ceiling |
| PUM-09 | Low | No pest/disease profile for pumpkin |
| PUM-10 | Low | Planting soil-temperature gate is 12 C, not the documented 10 C GDD base |
| PUM-11 | Low | `get_field_status` has no generic next-enabling-tool for the crop |
| PUM-12 | Low | No pumpkin varieties exist in the engine or catalog |
| PUM-13 | Low | Market quote unit for pumpkin is `bu` while its price and lots are pounds |

Severity counts: 0 Critical, 1 High, 7 Medium, 5 Low. Full fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
