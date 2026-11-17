# Crop care expansion

## Gap and intent

Everything in this document was flagged as important. The crop model is strong on physics but thin on *management choices and full-chain handling*. The user's instruction is explicit:

> "We should have a lot of this implemented and fully wired up. With regards to the choices — it should be up to the AI what to do with the field, we should process what they do to the field properly. Re per-field enterprise budgeting/crop-plans, ideally this would be calculated by the external AI, but if they seek professional advice from our system that's ok, but no cheating.. only what an IRL farmer could find out."

So the design rule for this whole document: **the engine processes whatever the agent decides; it never decides for the agent and never reveals hidden truth.** All new choices become tools/work orders; all professional-advice tools stay limited to real-world-known data.

Six gaps, each with a proposed implementation:

1. Tillage system choice.
2. Cover crops as an actionable practice.
3. Beneficial insects / biological control.
4. Specialty / vegetable post-harvest handling.
5. Protected cultivation (greenhouse / high tunnel / nursery).
6. Sensor-driven irrigation, fertigation, and VRI; plus per-field crop plans & budgets.

---

## 1. Tillage system choice

**Gap:** compaction, infiltration, erosion, and `soilMemoryYieldFactor` are modelled (`lat.md/crops.md#Soil`, `#Yield and harvest`, `src/farmbench/engine/soil.ts`), but there is no operator choice of tillage system driving them. Residue management and fuel passes are implicit at best.

**Proposal:**

- Add `tillageSystem: 'no_till' | 'strip_till' | 'reduced' | 'conventional' | 'ridge'` to field state (extend `field-state.ts`). Optional with a default so standard hashes stay stable (`realism_v1` or explicit data presence).
- Add a catalog table (`src/farmbench/catalog/tillage.ts`) with per-system: passes, fuel/labour hours, compaction change, erosion multiplier, residue cover, soil-temperature effect, weed/soil-memory effect, planter-downforce interaction (`plantingSeedbedFactor`, `downForceEstablishmentFactor`, `lat.md/crop-operations.md#Interventions`).
- New `set_tillage_system(fieldId, system)` tool and a `tillage` work-order operation that consumes crew hours and fuel via `planOperation` (`lat.md/engine-support.md#Memory and physics`), posting to the ledger through the scheduler.
Effects flow into existing functions rather than new parallel physics: `isTrafficable`/`soilTrafficabilityReason`, `erosionLossKgHaPerYear`, `dailyNitrogenMineralizationKgHa`, `soilMemoryYieldFactor`, `compactionUplift` (`lat.md/enterprise-economics.md#Varieties and soil grading`). A no-till field stays trafficable sooner after rain but may run cooler/wetter at planting; conventional tilts the other way.

## 2. Cover crops as an actionable practice

**Gap:** legume N credit and cereal-rye immobilization exist as coefficients (`legumeNCreditForCrop`, `cerealRyeImmobilizationPenaltyLbAc`, `lat.md/nutrient-herd-detail.md#Recommendations`) but not as something the agent plants and terminates.

**Proposal:**

- Add cover-crop species catalog (cereal rye, hairy vetch, crimson clover, radish, oats, mixtures) with seed cost, seeding rate, GDD/winter-hardiness, N scavenged/fixed, biomass, water use, weed suppression, and termination method windows.
- Add `plant_cover` and `terminate_cover` work-order operations plus `plant_cover_crop` / `terminate_cover_crop` tools. A cover crop occupies the field between cash crops and must be terminated before/around planting; late termination triggers the existing immobilization penalty and soil-moisture penalty, early termination reduces biomass benefit.
- Effects: N credit/scavenging feeds `applyNutrients`/`nutrientMassBalance`; erosion and weed suppression feed `erosionLossKgHaPerYear`, `advanceWeedSeedbank`, `pestPressureComponents`; water use feeds `waterStress`; termination cost/seed cost post to ledger.
- **No double count:** if a legume credit is already embedded in the corn MRTN band (`cornNitrogenRecommendation` explicitly avoids double subtraction), the cover-crop credit must use the same accounting path.

## 3. Beneficial insects / biological control

**Gap:** `PEST_PROFILES`, `diseaseInfectionPressure`, `pestDegreeDayPressure`, `economicThresholdPressure`, `pestTreatmentDecision`, and `projectResistanceTrajectory` (`lat.md/precision-agronomy.md#Pest pressure`) model pests and chemical treatment only. There are no beneficial organisms.

**Proposal:**

- Extend `pests.ts` with a `BENEFICIAL_PROFILES` catalog (lady beetles, lacewings, parasitic wasps, predatory mites, insectary plants). Reuse the same degree-day/pressure machinery so beneficials suppress `advancePestPressure` for target pest guilds.
- Add `release_beneficials` tool/work order with cost, timing, and weather/label constraints. Broad-spectrum sprays harm beneficials; targeted or biological options preserve them. `resistanceFactorAfterSpray` gains a "beneficials disrupted" consequence that can cause secondary flare-ups.
- `scoutingTruth`/`economicThresholdPressure` must be able to reveal beneficial presence so the agent can make an informed IPM decision.

## 4. Specialty / vegetable post-harvest handling

**Gap:** root-crop curing/storage exists (`store_root_crop`, `lat.md/tool-catalog.md#Markets and logistics`) and grain drying/aeration is deep (`lat.md/crop-operations.md#Hauling and storage`), but washing, packing, cooling, and grading lines for vegetables/specialty crops are absent.

**Proposal:**

- Add `postharvest_line` assets (wash/pack shed, hydro-cooler, forced-air cooler, grader/sizer) to the structures seam, with capacity, energy, labour, and cold-chain state analogous to `dairyTankTick`/`tankDumpNotice`.
- New work orders/tools: `wash_pack_lot`, `cool_lot`, `grade_lot`. Commodity-specific handling chains (e.g. leafy greens → hydro-cool → pack; potatoes → cure → size; fruit → grade → cool) extend `crop-quality.ts` (`potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, `maltingBarleyQuality`, `alfalfaForageQuality`).
- Effects: shelf life, spoilage, and grade determine whether a lot reaches `direct-channels`/`specialty-contracts`/`sell_direct` at full price or is downgraded. Cold-chain failure posts a loss like `tankDumpNotice`.
- Keeps within scope: all of these yield profit this year.

## 5. Protected cultivation

**Gap:** no greenhouse/high-tunnel/nursery/transplant enterprise. Season extension and controlled-environment yields are unavailable.

**Proposal:**

- Add structure kinds (`greenhouse`, `high_tunnel`, `nursery`, `cold_frame`) to `HOUSING_KINDS`/structure registry and `build_structure`/`repair_structure` tools (`lat.md/tool-catalog.md#Machinery and labor`).
- Model: capital and annual cost, heating/cooling energy, humidity/VPD control, CO2 optional, transplant raising, planting-date shift (bypass or relax `PLANTING_SLOPES`/`frostPlantingGate` within the enclosure), yield/quality uplift, and dedicated failure modes (storm, boiler outage, disease in high humidity — reuse `pests.ts`/`diseaseInfectionPressure`).
- Hook `costed-automation-upgrades.md#greenhouse_climate` as the optional automation upgrade; base greenhouses are manual.

## 6. Irrigation depth + crop plans/budgets (no oracle)

**Irrigation:** `irrigationWindowAdvice`, `irrigationStageWeight`, `wellCapacityMm`, `pivotUniformityFactor`, `checkIrrigationFeasibility`, `irrigationEnergyCostCents` (`lat.md/land-water.md#Irrigation timing`, `#Water rights`) already exist. Add:

- `schedule_irrigation` driven by an installed soil-moisture sensor (`info-sensors.ts#SENSOR_CATALOG`, `#sensorNoiseMultiplier`) — the agent can pay for better signal, exactly the information economy pattern in `lat.md/information-programs.md#Sensors and subscriptions`.
- `fertigation` as a combined work order that posts both irrigation and nutrient effects, respecting `application-constraints.ts` label checks and nutrient mass balance.
- Variable-rate irrigation per zone via `soil-variable-rate.ts`/zone fan-out (`lat.md/precision-agronomy.md#Variable rate`, `lat.md/engine-support.md#Zones and spatial readers`).

**Per-field crop plan / enterprise budget:**

- Add a `cropPlan` record (field-scoped): planned crop/variety, tillage system, cover crop, target yield, input rates (seed/fertilizer/chemical), planned operations and dates, revenue assumption, and a computed budget (cost, break-even price, expected margin). Tools `record_crop_plan`, `get_field_budget`, `get_field_plan`.
- Pattern it on `marketing-plan.ts#createMarketingPlanRecord` / `marketing-plan.ts#evaluateMarketingPlan` (`lat.md/marketing-channels.md#Marketing plans`) — a plan is a *record*, not an enforced rule; the agent is graded only on forecast accuracy if the benchmark chooses to surface that, and actual outcomes still come from physics.
- **The external AI computes its own budgets.** The in-game `get_crop_guide`, `get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance`, `advisorAdvice`/`standingRating`, `get_advice` (`lat.md/tool-catalog.md`, `lat.md/engine-support.md#Advisories and evidence`) may return only catalog economics, on-farm history, published guides, and skill-limited forecasts (`forecastWeatherWithConfidence`, `centralBand`). They must **never** expose true soil nutrient state, realized yield, hidden pest pressure, or next season's price.

## Accelerators already in the repo

- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/precision-agronomy.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md#Varieties and soil grading`.
- `lat.md/scheduler.md` (all new field actions are work orders), `lat.md/engine-support.md#Zones and spatial readers`, `#Effects and commands`.
- `src/farmbench/engine/soil.ts`, `agronomy.ts`, `pests.ts`, `storage-logistics.ts`, `drying.ts`, `crop-quality.ts`, `water-rights.ts`, `soil-variable-rate.ts`.

## Neutrality, determinism, and tests

- **Neutral scoring:** plans and advice earn nothing by themselves; only physical/economic outcomes score. Budget accuracy is optional feedback, not a score bonus.
- **No oracle:** an advice tool that leaks hidden state is a validity/capability failure (`secretExposureScan`, `capabilityMatrix`, `assertSeedDisclosure`, `lat.md/validity-evidence.md#Capabilities and disclosure`). Test explicitly that advice equals what catalog+history+forecast would allow.
- **Determinism:** new draws (cover-crop establishment, beneficial efficacy, post-harvest spoilage, greenhouse failure) get dedicated `RNG_STREAMS` entries and canonical zone addressing.
- **Invariants:** one plan per field per season, cover crop cannot occupy a field with a standing cash crop illegally, post-harvest lot lineage preserved (`traceabilityComplete`), no negative costs, bounded record caps.
- **Tests:** each tillage system moves the intended soil/erosion/fuel metrics; cover crop credit integrates with MRTN without double counting; beneficial release changes pest pressure and spray disrupts it; post-harvest chain preserves/downgrades grade correctly; greenhouse shifts planting window within bounds; irrigation/fertigation/VRI post correct effects; advice tools leak nothing; dual-basis NAV reconciles and exploit bots still fail.
