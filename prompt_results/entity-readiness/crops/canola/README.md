# Canola (`canola`) - individual-entity readiness audit

- **Entity:** the `canola` field crop ("Canola/rapeseed (spring type)"), catalog handling class `oilseed`, lot unit `bu` at a 50 lb/bu test weight.
- **Prompt:** `prompts/plan-prompt/crops-08-canola.md`.
- **Evidence base:** source-only audit of the current `/workspace/farmer-bench` tree. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. Nothing here is runtime-probed. Recorded probe context for a future run: seed `farmbench`, ruleset `realism_v1`, canonical opening via `buildStartingState`, horizon 365 days.
- **Units and arithmetic:** 5.5 lb/ac x 110,000 seeds/lb = 605,000 seeds/ac; x 0.65 final stand = 393,250 plants/ac; 60 bu/ac ceiling x 1,050 c/bu = 63,000 c/ac gross at the ceiling; 50 lb/bu test weight.

## Overall verdict

**Partially functional.**

**Technical support - partially supported.** The whole-field canola loop is wired: catalog identity, 5/30 C 1,100 GDD phenology, the Mar 15 - Apr 15 window with day-140 final planting, crust alert and replant trigger, shatter and bird exposure, oilseed grading at 50 lb/bu, storage rot with the oilseed self-heating gate, 8-10% safe drying (bushel lots dry normally), severe-moisture gates, pound-free bushel settlement at 1,050 c/bu, the 0.8 contract fallback and the specialty oil programme. The gaps are: the default zoned harvest drops the pollination value factor; hives cannot be rented without owning an apiary; canola has no pest/disease profile at all; and the specialty oil programme never enforces its oil-quality spec.

**Economic result - not established.** No fixed-seed 365-day run was performed. Source arithmetic: at the 60 bu/ac ceiling the gross is $630/ac; `seed-canola` at 850 c/lb x 5.5 = 4,675 c/ac (7.4% of gross), against engine variety seed costs of 6,400-7,600 c/ac. The pollinator lever is capped at +7.5%, worth at most ~$47/ac at the ceiling, against $125/ac per 20 hives at catalog hive value - the hive does not repay itself on canola alone. The scripted reference year is unprofitable on seeds 1-3 (committed artifact); no canola profitability is inferred from it.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 5.5 lb/ac, 50 lb/bu, pollination flag, `canola_oil` programme |
| 02 Site and soil | Fully functional | [stage-02](stage-02-site-and-soil.md) - soil/pH/trafficability/rotation live; legume credit and +2% quality credit explicitly excluded for canola |
| 03 Nutrition | Fully functional | [stage-03](stage-03-nutrition.md) - 80 lb/ac reference, beta uptake, export on the 50 lb/bu basis; no legume N credit |
| 04 Weather and climate | Fully functional | [stage-04](stage-04-weather-and-climate.md) - Celsius GDD, 30 C ceiling, heat rule, pollination weather gate live |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - no hive-rental path without an apiary (CAN-02) |
| 06 Planting calendar | Fully functional | [stage-06](stage-06-planting-calendar.md) - window, 5 C gate, day 140, crust alert, replant trigger, 0.65 stand priced |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - stage/GDD live; no generic next-tool hint (CAN-06) |
| 08 Harvest timing | Fully functional | [stage-08](stage-08-harvest-timing.md) - moisture/drydown/shatter exposure and 7-day moisture forecast live |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - whole-field complete; zoned path drops pollination (CAN-01) |
| 10 Sale economics | Partially functional | [stage-10](stage-10-sale-economics.md) - quote authority sound; oil spec not gated (CAN-04) |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, self-heating, mould, grade ageing, bin entry, bushel drying |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, identity gates, 0.8 fallback, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation durable; seed-cost authorities disagree (CAN-05); economics not established |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| CAN-01 | Medium | Zoned harvest settlement omits the pollination value factor |
| CAN-02 | Medium | No hive-rental path for a grower without an apiary; owned hives are not field-scoped |
| CAN-03 | Medium | Canola has no pest/disease profile, so Sclerotinia, blackleg and flea beetle never occur |
| CAN-04 | Medium | `canola_oil` oil-quality/FFA spec is declared but not gated |
| CAN-05 | Low | Three provisional seed-cost authorities disagree by ~1.4-1.6x |
| CAN-06 | Low | `get_field_status` has no generic next-enabling-tool for the annual crop lifecycle |
| CAN-07 | Low | Canola and sunflower both host Sclerotinia in reality but share no pathogen host group |

Severity counts: 0 Critical, 0 High, 4 Medium, 3 Low. Full fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md); method and unverified claims are in [verification.md](verification.md).
