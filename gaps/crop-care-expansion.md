# Crop care expansion

> **Implementation status — Phase 2 (execution depth):** tillage policy (fuel/residue/compaction/erosion multipliers, no-till till refusal), spray-disrupted beneficial insects, cover-crop termination N return and agent-authored crop plans/budgets are implemented. See `lat.md/crops.md#Tillage strategy and field plans` and `lat.md/precision-agronomy.md#Beneficial insects`. Specialty post-harvest lines, protected cultivation (structures, yield, frost buffering, energy; transplant raising remains future work), agent-authored variable-rate irrigation, sensor-probe irrigation scheduling and paired fertigation are now implemented (final expansion batch).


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

**Gap:** individual tillage already exists with real physics: the `till` operation runs through `applyFieldOperationCompletion`, moves compaction via `compactionUplift`, incorporates pending lime, clears failed stands, and stamps `lastTillageYearIndex/Day`; fields already track `residueKgHa`, `compaction`, `erosionLossKgHa`, `stoneLoad`, and `plowRequiredNext`. What is missing is a *system* choice — no-till/strip-till/reduced/conventional/ridge as a recorded strategy that drives pass count, fuel, residue cover, erosion, and planting conditions across the season instead of one-off passes.

**Proposal:**

- Add optional `tillageSystem` to field state (extend `field-state.ts`; default keeps standard hashes stable) plus a catalog table (`src/farmbench/catalog/tillage.ts`) with per-system: passes, fuel/labour hours, compaction change, erosion multiplier, residue cover, soil-temperature effect, weed/soil-memory effect, and planter interaction (`plantingSeedbedFactor`, `downForceEstablishmentFactor`, `lat.md/crop-operations.md#Interventions`).
- Drive the existing `till` work order from the policy (and add a `set_tillage_system` record tool). If a dedicated `tillage` operation is added, extend both `WORK_ORDER_OPERATIONS` and the `WorkOrderEffectData` union, and thread zone commits through `applyProportionalFieldEffect`/`zoneFactor`.
- Effects reuse existing functions rather than new physics: `isTrafficable`/`soilTrafficabilityReason`, `erosionLossKgHaPerYear`, `dailyNitrogenMineralizationKgHa`, `soilMemoryYieldFactor`, `compactionUplift` (`lat.md/enterprise-economics.md#Varieties and soil grading`). No-till stays trafficable sooner after rain but may run cooler/wetter at planting; conventional tilts the other way.

## 2. Cover crops as an actionable practice

**Gap:** cover crops are half-present. `cover_mix` is already a plantable `CropId`; agronomy treats it (and alfalfa) as cover for the weed seed bank; `coverCropNitrogenCredit` prices biomass N; `coverCropId` feeds nutrient recommendations (some referencing species such as `cereal_rye`/`oilseed_radish` that are not yet plantable `CropId`s); and a `terminate_cover` operation exists in `WORK_ORDER_OPERATIONS` with no completion effect. What is missing is the full practice: diverse plantable species, an explicit plant-cover flow, and termination timing/biomass/water-use tradeoffs.

**Proposal:**

- Extend the cover-crop catalog with the referenced species (cereal rye, hairy vetch, crimson clover, oilseed radish, oats, mixes) as `CropId`/catalog rows, with seed cost, seeding rate, GDD/winter-hardiness, N scavenged/fixed, biomass, water use, weed suppression, and termination method windows.
- Add a `plant_cover_crop` flow (or extend `plant` with a cover `cropId`) plus a real `terminate_cover` completion effect. A cover crop occupies the field between cash crops and must be terminated before/around planting; late termination triggers the existing immobilization penalty and a soil-moisture penalty, early termination reduces biomass benefit.
- Effects: N credit/scavenging routes through `coverCropNitrogenCredit` into `applyNutrients`/`nutrientMassBalance`; erosion and weed suppression feed `erosionLossKgHaPerYear`, `advanceWeedSeedbank`, `pestPressureComponents`; water use feeds `waterStress`; termination/seed cost posts to the ledger.
- **No double count:** if a legume credit is embedded in the corn MRTN band (`cornNitrogenRecommendation` explicitly avoids double subtraction), route the cover-crop credit through the same accounting path.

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

- Add protected-cultivation structure kinds (`greenhouse`, `high_tunnel`, `nursery`, `cold_frame`) to a crop-structure seam. Note the existing `HOUSING_KINDS` are animal facilities and there is no `build_structure` tool — only `create_housing` (animals) and `repair_structure`; a small `create_structure`/`build_structure` path for crop structures is part of this proposal.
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
- `WORK_ORDER_OPERATIONS`/`WorkOrderEffectData` (`scheduler/work-orders.ts`) and `applyFieldOperationCompletion` (`engine/crop-operations.ts`) — the extension points for tillage, cover, and post-harvest operations; zone commits via `scheduler/zone-commit.ts`.
- Catalog additions (tillage, cover crops, post-harvest lines, protected structures, irrigation controllers) must pass schema validation, `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` coverage, and `catalog_lint.ts`; new constants are provisional until sourced.

## Implementation guide

### Where to start

- `lat.md/`: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/precision-agronomy.md`, `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md#Varieties and soil grading`, `lat.md/information-programs.md#Sensors and subscriptions`.
- Field and agronomy: `src/farmbench/engine/state/field-state.ts`, `engine/soil.ts`, `engine/agronomy.ts`, `engine/crop-operations.ts#applyFieldOperationCompletion`.
- Operations: `src/farmbench/engine/scheduler/work-orders.ts` (`WORK_ORDER_OPERATIONS`, `WorkOrderEffectData`), `engine/scheduler/zone-commit.ts`.
- Chains: `engine/crop-quality.ts`, `engine/storage-logistics.ts`, `engine/drying.ts`, `engine/water-rights.ts`, `engine/soil-variable-rate.ts`.
- Tools: `src/farmbench/tools/registry/field-work.ts`, `registry/storage.ts`, `registry/logistics.ts`, `registry/water.ts`.
- Catalog: `src/farmbench/catalog/` loaders + `catalog/data/` JSON.

### Build sequence

1. **Tillage policy** — optional `tillageSystem` on `field-state.ts`; new `catalog/tillage.ts` + loader; drive the existing `till` operation; expose `set_tillage_system`.
2. **Cover crops** — add plantable species (extend `CROP_IDS`/crops catalog or a dedicated cover table); implement a real `terminate_cover` effect in `applyFieldOperationCompletion`; route biomass N through `coverCropNitrogenCredit` and water use through `waterStress`.
3. **Biological control** — extend `pests.ts` profiles with beneficials, add a `release_beneficials` action, and make broad-spectrum sprays disrupt them.
4. **Post-harvest** — add `postharvest_line` assets to the structures seam, cold-chain state like `dairyTankTick`, and `wash_pack_lot`/`cool_lot`/`grade_lot` tools; route grade/spoilage into `direct-channels`/`specialty-contracts`.
5. **Protected cultivation** — add crop-structure kinds plus a `create_structure`/build path (there is no `build_structure` today); model energy/VPD and the planting-window shift; hook the automation asset.
6. **Irrigation + plans** — sensor-driven `schedule_irrigation`, a `fertigation` combined operation, zone-level VRI; add a `cropPlan` record and `record_crop_plan`/`get_field_budget` tools patterned on `marketing-plan.ts`.

### Implementation considerations

- **Operations must go through the scheduler.** Extending a work order means updating `WORK_ORDER_OPERATIONS` *and* the `WorkOrderEffectData` union, then handling completion in `applyFieldOperationCompletion`; zone work must scale through `applyProportionalFieldEffect`/`zoneFactor`. A new operation is a golden-review change.
- **Don't duplicate existing physics.** `till` already does compaction/lime/residue; `cover_mix` already exists; reuse `erosionLossKgHaPerYear`, `compactionUplift`, `advanceWeedSeedbank`, `waterStress`, `pestPressureComponents`.
- **No double-counted nitrogen.** Follow the `cornNitrogenRecommendation` convention (soybean credit already baked into the MRTN) when adding cover-crop/legume credits.
- **No oracle.** Extend `advisorAdvice`/`get_corn_mrtn_n_rate_band`/`get_soybean_nitrogen_guidance` only with data a farmer could obtain; do not read hidden soil truth or realized yield. Verify against the capability/secret scans.
- **Catalog provenance:** every new `content/value` row needs a source or a provisional tag; `catalog_lint.ts` and `assertSourceRegister`/`assertProvisionalCoverage` must pass.
- **Standard runs stay stable:** new field fields optional, new catalogs additive, new operations gated by data presence or `realism_v1`.

### Test hooks

- Unit: each tillage system moves compaction/erosion/fuel in the expected direction; terminate-cover removes the stand and credits N without double counting.
- Property: cover water use and biomass scale with weather/GDD but never drive `waterStress` negative.
- Integration: post-harvest chain preserves or downgrades a lot correctly; greenhouse shifts the viable planting window; fertigation posts both water and nutrient effects.
- Capability: advice tools return nothing beyond catalog/history/forecast.
- Golden: no-till default and no-new-catalog run unchanged.

## Neutrality, determinism, and tests

- **Neutral scoring:** plans and advice earn nothing by themselves; only physical/economic outcomes score. Budget accuracy is optional feedback, not a score bonus.
- **No oracle:** an advice tool that leaks hidden state is a validity/capability failure (`secretExposureScan`, `capabilityMatrix`, `assertSeedDisclosure`, `lat.md/validity-evidence.md#Capabilities and disclosure`). Test explicitly that advice equals what catalog+history+forecast would allow.
- **Determinism:** new draws (cover-crop establishment, beneficial efficacy, post-harvest spoilage, greenhouse failure) get dedicated `RNG_STREAMS` entries and canonical zone addressing.
- **Invariants:** one plan per field per season, cover crop cannot occupy a field with a standing cash crop illegally, post-harvest lot lineage preserved (`traceabilityComplete`), no negative costs, bounded record caps.
- **Tests:** each tillage system moves the intended soil/erosion/fuel metrics; cover crop credit integrates with MRTN without double counting; beneficial release changes pest pressure and spray disrupts it; post-harvest chain preserves/downgrades grade correctly; greenhouse shifts planting window within bounds; irrigation/fertigation/VRI post correct effects; advice tools leak nothing; dual-basis NAV reconciles and exploit bots still fail.
