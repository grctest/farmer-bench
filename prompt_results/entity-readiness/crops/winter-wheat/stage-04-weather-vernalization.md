# Stage 4 - Weather and climate: good and bad

## Stage question

Is winter wheat's GDD basis (0/25 C, 1,650 C-days) and - uniquely - its vernalization requirement actually gated, published and consequential, and are the small-grain water-stress Ky (1.0 overall, 1.3 at boot-anthesis), crusting, waterlogging, boot-anthesis drought, flowering heat, hail, winterkill and Fusarium head-blight paths live?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Weather/stand readouts through `get_field_status`; vernalization fields in `get_observation` (`src/farmbench/engine/observe-views.ts:721-745`). |
| Reachable | Pass | Seeded weather is the engine input (`src/farmbench/engine/weather.ts#dailyWeather`); the stand carries `vernalizationHours` from planting. |
| Executed | Partial | Field stand: vernalization scales GDD and hard-gates flowering. Zone stand: `advanceZoneTick` credits no chilling and applies no vernalization or photoperiod scaling. |
| Effective | Partial | Field stand responds; zone stand matures on raw thermal time regardless of vernalization (`isZoneMature`). |
| Observable & recoverable | Partial | Progress/`satisfied`/diagnosis published for field stands; nothing for zone stands. Fusarium spray-window alert does not cover winter wheat. |
| Settled & durable | Pass | `vernalizationHours` is persisted, irreversible and carried over the year boundary (`src/farmbench/engine/phenology.ts:185-186`, `advanceCropStandTick` 664-670). |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| GDD base 0 / upper 25 / 1,650 | `winter_wheat.json` `gdd`; `src/farmbench/engine/agronomy.ts` uses `crop.gdd.base_c`/`upper_c` at planting (`crop-completion.ts:1120-1135`) | source-verified | Confirmed |
| Vernalization requirement is 600 chilling hours | `src/farmbench/engine/phenology.ts:134` (`VERNALIZATION_REQUIRED_CHILLING_HOURS`), `src/farmbench/engine/agronomy.ts:256` (`WINTER_WHEAT_CHILLING_HOURS`) | source-verified | Confirmed (duplicated constants, both 600) |
| Chilling is credited at Night from soil temperature | `src/farmbench/engine/agronomy.ts:1996-2003` (24 h if soil < 7 C else 3.6 h), `CHILLING_SOIL_TEMP_C = 7` at `agronomy.ts:1074` | source-verified | Confirmed |
| Chill is irreversible and persists | `src/farmbench/engine/phenology.ts:664-670`; invariants shape at `src/farmbench/engine/state/invariants.ts#assertCropStands` | source-verified | Confirmed |
| GDD is scaled by vernalization progress | `src/farmbench/engine/phenology.ts:1064-1101` (`effectiveGddForDay`), called by `quarterlyCropGdd` (`agronomy.ts:1126-1185`) | source-verified | Field stand only |
| Flowering is hard-gated on vernalization | `src/farmbench/engine/phenology.ts:588-613` (`stageForStandGdd`) | source-verified | Field stand only |
| Zone advance credits no chill and applies no vernalization | `src/farmbench/engine/crop-zones.ts:653-693` (`advanceZoneTick` passes plain `gddForDay` and no `vernalizationHoursDelta`) | source-verified | **Gap (WW-C01)** |
| Zone maturity ignores stage | `src/farmbench/engine/crop-zones.ts:704-708` (`isZoneMature`: `stage === 'mature' || gddAccrued >= gddTarget*0.95`) | source-verified | **Gap** |
| Vernalization progress is published | `src/farmbench/tools/registry/observability.ts:989-1052`; `src/farmbench/engine/observe-views.ts:538-570`, `721-745` | source-verified | Field stand only |
| Small-grain Ky is 1.0 overall / 1.3 at boot-anthesis | `src/farmbench/engine/yield.ts:195-198` (`waterStressKy` for `small_grain`), stage mapping `yield.ts:262-264` | source-verified | Confirmed |
| Ky is consumed in the live ET-deficit path | `src/farmbench/engine/agronomy.ts:1930-1960` (`etWaterQualityFactor` -> `etDeficitYieldFactor`) | source-verified | Field stand only |
| `waterStressFactor` is advisory only | No production caller in `src/` (only `src/farmbench/validity/metamorphic.ts`); documented in `lat.md/crops.md:35` | source-verified | Advisory |
| Crusting reduces emergence | `src/farmbench/engine/crop-zones.ts:1562-1650` (`cropWeatherStress`, `crustingEmergenceLossFraction`) consumed at `agronomy.ts:1553-1565` | source-verified | Field stand only |
| Replant trigger for wheat | `REPLANT_TRIGGERS` has no `winter_wheat` (`src/farmbench/engine/timing-curves.ts:522-580`), so `replantRecommended` is always false for wheat | source-verified | No trigger |
| Boot-anthesis drought priced | Through Ky stage at `stage === 'flowering'` (`yield.ts:262-264`) | source-verified | Field stand only |
| Flowering heat priced | `floweringHeatGroup` maps wheat to `small_grain` (`crop-zones.ts:1497-1504`), `floweringHeatYieldFactor` (`timing-curves.ts:699-717`) consumed at `agronomy.ts:1850-1890` | source-verified | Field stand only |
| Hail damage priced | `src/farmbench/engine/yield.ts#hailDamageFactor` consumed in `agronomy.ts:1730-1745` | source-verified | Field stand only |
| Winterkill gate exists | `frostKillGate` (`agronomy.ts:834-845`), hardiness `-5 C` (`agronomy.ts:407-413`) | source-verified | Field stand only |
| Fusarium infection pressure bootstraps from humidity | `cropWeatherStress` (`crop-zones.ts:1625-1650`) -> `infectionPressure` persisted (`agronomy.ts:1973-1974`) | source-verified | Field stand only |
| Fusarium spray-window alert covers winter wheat | `CROP_SPRAY_WINDOWS` has `dry_bean`, `barley`, `potato` only (`src/farmbench/engine/pests.ts:1250-1290`) | source-verified | **Gap (WW-H03)** |
| GDD is Celsius; F input scales by 1.8 | `src/farmbench/core/units.ts:168-181` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`), catalog unit check `src/farmbench/catalog/crops.ts:62-92` | source-verified | Confirmed |

## End-to-end trace

1. Public tool: `get_field_status`, `get_crop_guide`, `get_field_harvest_outlook`, `spray_field`.
2. Schema/registration/availability: observe and field-work domains.
3. Handler: `createAgronomySystem` per tick (`src/farmbench/engine/agronomy.ts:1209`).
4. Engine mutation: `quarterlyCropGdd` (thermal x vernalization x photoperiod x solar) -> `advanceFieldCrop` -> `advanceCropStandTick` writes `gddAccrued`, `vernalizationHours`, `stage`, quality history.
5. Scheduler/Night: chill credited on the Night tick; weather events (hail/frost/heat dome) applied per tick.
6. Observation: stage, GDD, vernalization progress/satisfaction, frost risk, water/N stress, flowering projection.
7. Ledger/NAV: stress lowers cumulative quality -> lower biological yield -> lower growing-crop NAV (`src/farmbench/engine/crop-valuation.ts:47-72`).
8. Invariants: stand fields validated each tick (`invariants.ts#assertCropStands`).

## Source-verified specifics

- Between March and June of the harvest year, a field stand reaches maturity at run day ~111 and is harvestable at ~125.1 on the sweep weather path - 1.9 days before the catalog Jul 5 window opens (`tests/unit/engine/phenology-maturity-sweep.test.ts`, committed-artifact).
- Photoperiod is applied only to the `long_day` class, which includes all vernalization-flagged stands (`agronomy.ts:270-276`, `1119-1185`), with a 12-hour critical day and 0.5 sensitivity.
- Warm-autumn failure is diagnosable on field stands via `vernalizationDiagnosis` (`observability.ts:1031-1035`).

## Gaps

- Zone stands never accumulate chilling hours and never go through `stageForStandGdd` with a real chill count; they are harvested on GDD alone. This defeats the crop's defining trait on the shipped field (WW-C01).
- No Fusarium spray-window alert for winter wheat, although harvest settlement prices head timing for it (WW-H03).
- Crusting loss on wheat cannot produce replant advice because no wheat replant trigger exists (WW-M04).
- `waterStressFactor` is advertised in the prompt as a consumed factor but is advisory; the live path is `etDeficitYieldFactor` (Low prompt drift).
