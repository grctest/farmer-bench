# Sunflower (`sunflower`) - individual-entity readiness audit

- **Entity:** the `sunflower` field crop ("Sunflowers"), catalog handling class `oilseed`. The ornamental `sunflower_flowers` entity is out of scope.
- **Prompt:** `prompts/plan-prompt/crops-07-sunflower.md`.
- **Evidence base:** source-only audit of the current `/workspace/farmer-bench` tree. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. Nothing here is runtime-probed: no fixed-seed run, test suite, dispatcher probe or model provider was executed. Recorded probe context for a future run: seed `farmbench`, ruleset `realism_v1` (the sole ruleset), opening `buildStartingState` with the canonical opening, horizon 365 days.
- **Units and arithmetic:** 2,200 lb/ac ceiling x 25 c/lb = 55,000 c/ac gross at full yield; 22,000 seeds/ac x 0.9 final stand = 19,800 plants/ac; catalog test-weight band 28-32 lb/bu (midpoint 30) is the single lb<->bu authority.

## Overall verdict

**Partially functional.**

**Technical support - partially supported.** All thirteen stages have a live implementation on at least one path, and the whole-field loop (plant -> grow -> harvest -> grade -> store -> sell) is wired in pounds end to end. Two classes of defects keep it from being fully functional: (a) the pounds-denominated oilseed lot is not handled by the drying/hauling/elevator machinery, which is bushel-typed, so the severe-moisture gate is skipped while the wet lot has no drying remedy; (b) the zoned harvest settlement - the path the default opening uses - drops sunflower's pollination value factor and its shared-Sclerotinia disease branch that the whole-field path applies.

**Economic result - not established.** No fixed-seed 365-day run was performed, so profitability is not claimed. Source arithmetic bounds the pollination lever: at full hive coverage the factor is at most 1.075 (`1 + 0.15 x 0.5`), i.e. at most +7.5% of $550/ac = ~$41/ac, while 20 hives for 40 acres cost 20 x 25,000 c = $5,000 ($125/ac) at catalog hive value - the hive cost exceeds the sunflower yield gain unless colonies are shared across several pollinated fields or earn honey. The scripted reference year is unprofitable on seeds 1-3 (committed artifact), so no entity profitability is inferred from it.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 22,000 seeds/ac, lb unit, pollination flag, `sunflower_oil` programme |
| 02 Site and soil | Fully functional | [stage-02](stage-02-site-and-soil.md) - class/pH/trafficability/stone/rotation/Sclerotinia/mulch live |
| 03 Nutrition | Partially functional | [stage-03](stage-03-nutrition.md) - beta uptake, sufficiency and export live; uptake target 2,500 > 2,200 ceiling |
| 04 Weather and climate | Partially functional | [stage-04](stage-04-weather-and-climate.md) - Celsius GDD, 38 C ceiling, heat rule live; Ky misses seed fill |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - no hive-rental path; no Sclerotinia spray window for sunflower |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - window and day-165 deadline live; no replant trigger; 0.9 stand not priced |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - stage/GDD/pollination live; few generic next-tool hints |
| 08 Harvest timing | Fully functional | [stage-08](stage-08-harvest-timing.md) - moisture/drydown/shatter/bird paths live at settlement and observation |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - whole-field path complete; zoned path drops pollination/Sclerotinia |
| 10 Sale economics | Partially functional | [stage-10](stage-10-sale-economics.md) - lb quote authority sound; haul/elevator path treats lb as bu; oil spec not gated |
| 11 Storage | Partially functional | [stage-11](stage-11-storage.md) - wet clock, oilseed self-heating, mould and grade ageing live; `dry_batch` refuses lb lots |
| 12 Unsellable and failed output | Partially functional | [stage-12](stage-12-unsellable-and-failed-output.md) - sample grade and refusals live; 15% severe gate enforced at spot but skipped at specialty/direct/elevator |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation memory durable; second-season and economics not established |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| SUF-01 | High | 15% severe-moisture gate is skipped at specialty/direct/elevator outlets for pound oilseed lots |
| SUF-02 | High | `dry_batch` refuses non-bushel lots, so wet sunflower has no drying remedy |
| SUF-03 | High | Haul/elevator path counts sunflower pounds as bushels (handling, drying, queue, payload) |
| SUF-04 | Medium | Zoned harvest settlement omits pollination value factor and sunflower Sclerotinia branch |
| SUF-05 | Medium | No `REPLANT_TRIGGERS.sunflower`, so the crusting/replant work order cannot fire |
| SUF-06 | Medium | Published 0.9 final-stand fraction is not applied to sunflower yield |
| SUF-07 | Medium | `sunflower_oil` oil/FFA quality spec is declared but not gated |
| SUF-08 | Medium | No hive-rental path for a grower without an apiary; owned hives are not field-scoped |
| SUF-09 | Medium | Sunflower has no Sclerotinia spray-window alert or pressure readout |
| SUF-10 | Low | Water-stress Ky stage map omits the catalog "seed fill" peak |
| SUF-11 | Low | Nutrient uptake baseline targets 2,500 lb/ac above the 2,200 lb/ac yield ceiling |
| SUF-12 | Low | `get_field_status` has no generic next-enabling-tool for the annual crop lifecycle |
| SUF-13 | Low | Three provisional seed-cost authorities disagree by ~3-4x |

Severity counts: 0 Critical, 3 High, 6 Medium, 4 Low. The full ranked list with exact fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method, evidence classes and unverified claims are in [verification.md](verification.md).
