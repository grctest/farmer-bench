# Verification — alfalfa

## Evidence identity

Seed `1` (repeat seeds `2` and `3` declared by the prompt, **not executed**), ruleset `standard` prompt default / sole source ruleset `realism_v1`, opening standard scenario on leased field `F-001` (40 ac, two strip zones, 10,000,000¢ cash), observability `full`, livestock detail `herd` (source default `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days with 730-day assertions for stand-age/year-boundary claims, `realism_v1` for zone/weather seams.

Authorized probe evidence: **none** (no operator authorization was given; no probe was run).

## Source-derived checks

1. **Catalog identity** [committed-artifact]: `src/farmbench/catalog/data/crops/alfalfa.json` publishes `gdd.base_c 5`, `upper_c 30`, `to_maturity_c_days 1000` with `basis: per_cut`; planting window Aug 10–Sep 10; seed 17.5 lb/ac; `typical_final_stand_fraction 0.5`; harvest months `[5,6,8,9]`; `yield_ceiling 6 t/ac`; `base_price 15,000¢/t`; `nitrogen_credit_lb_ac: null`. `seed-alfalfa` is 520¢/lb. `grain-handling.json` alfalfa profile: typical harvest 20–30%, ideal 14–16%, safe 15–18%, drying gate 18%, severe 22%, handling class `hay`.
2. **Equipment identity** [committed-artifact]: `forage_cutter` is a tractor-mounted mower with capabilities `harvest, terminate_cover, mow_forage, rake_forage` and `crop_scope ["alfalfa","cover_mix"]`; `baler_hay_equipment` carries `bale_straw, bale_forage`; the starting fleet contains neither.
3. **Establishment and stand age** [source-verified]: `alfalfaEstablishmentFactor` (`src/farmbench/engine/crop-quality.ts:574-592`) is `clamp((0.5+0.5·population)·waterFactor·lateFactor, 0.55, 1.05)` with `lateFactor = max(0.8, 1-(day-250)·0.005)`. `alfalfaStandAgeFactor` (`:595-598`) is `clamp(1-(age-1)·0.08, 0.65, 1)`. `alfalfaForageQuality` (`:601-623`) grades at 0.85/0.70 into US No. 1 / US No. 2 / sample.
4. **Perennial terms** [source-verified]: `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:1108-1181`) sets `perennial = gdd.basis === 'per_cut' && !isFlower`, `expectedCutsPerYear = harvest.months.length` (4), `standLifeYears = 4`, `kind: 'perennial'`, and an establishment cost of `annualYieldPotential × price × 0.5`; the day-365 night expiry is at `:1871-1879` and the matching uptake guard at `src/farmbench/engine/agronomy.ts:1413-1418`.
5. **Zoned divergence** [source-verified]: `zoneValuationFor` (`src/farmbench/engine/crop-zones.ts:461-477`) returns `kind:'annual'`, `standLifeYears:1`, `expectedCutsPerYear` default 1, no establishment cost; `harvestZone` (`:1432-1480`) removes the stand of every non-flower zone and marks it `fallow`; `advanceZoneTick` (`:800-820`) receives no management quality, so stand age and rotation credit never reach zone stands; `zoneStandPlanterParity` (`:603-625`) has no caller.
6. **Forage seam** [source-verified]: `FORAGE_CROPS.alfalfa` yield 6,000 kg/ha, base quality 92, safe 15–18%; `forageCutBlockReason` refuses a second cut in a field-year (`src/farmbench/engine/forage.ts:443-453`); `baleForage` prices hay at 18¢/kg, refuses ≥22% moisture, stamps combustion risk from 18% to 22%, and applies the early-cut/rain price factor (`:1037-1131`); `forageLotSaleBlockReason` refuses only at unreachable ≥22%/`unsaleable` or the reachable >20% + >24 h silo-heating branch (`:319-342`); `advanceForageNight` cures, spoils, caps combustion at 20%, resolves tests and closes the feed budget (`:773-967`).
7. **Harvest value paths** [source-verified]: whole-field `forageMaturityFeedFactor` and 4-day rain damage at `src/farmbench/engine/crop-completion-harvest.ts:779-788,1309-1316`; zoned `settleZonedHarvest` passes `rainDamagePct: 0` and omits the feed factor (`src/farmbench/engine/crop-zone-commit.ts:418-432,561-567`).
7. **Grading and settlement** [source-verified]: `GRADE_DISCOUNTS` US No. 1 0, US No. 2 0.02, sample 0.15, default 0.05 (`src/farmbench/engine/grade-discounts.ts:15-67`); `settledLotPriceCents` applies grade to the market quote and resolves refusals (`src/farmbench/engine/market-sale-paths.ts:476-718`); `cropQualityRefusal` has no alfalfa branch (`src/farmbench/engine/crop-quality.ts:2321-2404`); `CONTRACT_DISCOUNTED_CROPS` includes alfalfa with fallback 0.8 (`src/farmbench/engine/timing-curves.ts:1042-1111`).
8. **Specialty programme** [source-verified]: `premium_alfalfa` exists with documents `cleanout_log, off_type_sample, moisture_certificate, grade_certificate`, 800¢/bu premium, delivery day 152, no `allowedCropIds` (`src/farmbench/engine/specialty-contracts.ts:970-995`), so `specialtyProgrammeAcceptsCrop('premium_alfalfa','alfalfa')` is true (`:1132-1140`).
9. **Persistence and history** [source-verified]: `UNHARVESTED_HISTORY_MARKERS` is pumpkin/dry bean only (`src/farmbench/engine/field-history.ts:689-693`); `rotationQualityCreditEligibleSuccessor` excludes canola only (`src/farmbench/engine/crop-quality.ts:632-640`); `withHarvestHistoryOncePerCropYear` keeps one row per crop-year (`src/farmbench/engine/crop-completion-harvest.ts:381-401`).
10. **Termination** [source-verified]: `COVER_TERMINATION_CROP_IDS` includes alfalfa (`src/farmbench/tools/registry-work-orders.ts:197`), and `applyCoverTermination` banks residue N and removes the stand (`src/farmbench/engine/crop-operations.ts:1446-1574`).
11. **Night wiring** [source-verified]: `advanceForageNight` is called from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:536`); forage storage ageing runs in the Night agronomy pass (`src/farmbench/engine/agronomy.ts:2194-2201`).
12. **Absence check** [source-verified]: `rg -i "winterkill|winter_kill|winterKill" src/farmbench` returns no matches.

## Replay and year-boundary assertions (to run only when authorized)

These are the assertions a future authorized probe should execute; they are **not** results.

1. Fixed-seed (`1`, then `2`, `3`) 730-day run: plant alfalfa inside the window, take every mature cut; assert `cutIndex` increments, `cumulativeQuality` resets to 1 after each cut, the stand remains on the field, and the `perennialStands` NAV bucket is non-zero between cuts.
2. Zoned parity: plant on `F-001` (two zones), cut once; assert `zone.cropStand` still exists and a second cut is possible after another 1,000 GDD (fails today per C1).
3. Stand age: record `alfalfaStandAgeFactor` at the start of years 1–4; assert monotone decline and that expiry fires with a notice before deletion.
4. Winterkill: seed Sep 10 vs Aug 15 under identical weather; assert a materially lower spring stand quality/yield for the late seed (fails today per H1: both are identical).
5. Rain/wet bale: cut into rain, bale above 22% (assert refusal) and at 20.5% held 48 h (assert sale refusal at **every** outlet, including `sell_spot`).
6. Year boundary: snapshot day 364 and day 1 of the next year; diff stand, bale lots, `fieldHistory`, `forage.lots`, ledger balances and NAV; assert no silent stand reset, no bale-state reset and no duplicate ledger post.
7. Replay: replay the same transcript twice; assert identical `stateHash` chain and no double bale/rake postings (`rake_forage` is the known risk, L1).
8. Invariants: every Night close passes `assertStateInvariants` including `assertForageState`; NAV breakdown reconciles (`assertNavBreakdownReconciles`).
9. Seeds 2 and 3: repeat 1–8 to show the outcome is seed-stable, not a seed-1 accident.

## Explicit non-re-probed statements

- No dispatcher call was executed; no public tool success is asserted anywhere in this audit.
- No `bun test`, lint, typecheck, `lat check`, full check chain, probe or live model provider was run.
- No 365- or 730-day simulation was executed; all progression, settlement and season claims are source derivations, not observed outcomes.
- Economic figures are catalog/source inputs (15,000¢/t, 18¢/kg, 6 t/ac, 6,000 kg/ha, seed 520¢/lb, machinery 1,200,000¢/3,500,000¢), not realized profits.
- Seeds 2 and 3 and the 730-day horizon are declared in the run identity but were not executed; `realism_v1` zone/weather seams were verified in source, not in a run.
- Prior `prompt_results/` text is historical and was used only for the "Resolved since prior audit" section.
