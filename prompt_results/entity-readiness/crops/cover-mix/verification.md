# Verification record — `cover_mix`

**Date:** 2026-12-29
**Method:** source-only audit. No live model provider, no `bun test`, no full check chain, no runtime dispatcher probe (operator authorization was not given). Runtime behaviour is **not re-probed**.
**Fixed seed / ruleset / opening scenario / horizon** for any arithmetic in these reports: standard ruleset, default opening scenario (`src/farmbench/engine/scenario.ts`), 40-acre `F-001` field (with two opening strip zones), 365-day horizon. No entity 365-day run was executed; all arithmetic is **source-derived**.

## Design docs read

Consulted `README.md`, `CHANGELOG.md`, and the non-test `lat.md/` corpus with targeted reads for the cover-mix seams:

- `lat.md/crops.md` (Soil; Crop development; Yield and harvest; Planting timing and weather losses; Nutrients and fertilizer; Tillage strategy; Intercropping and polyculture; Forage enterprise)
- `lat.md/crop-operations.md` (Interventions; Nutrient uptake and settlement; Hauling and storage; Quality grading; Valuation and moisture; Harvest losses and field history)
- `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/scheduler.md`, `lat.md/machinery-labor.md`
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`

The current implementation map in `lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md` was used to establish current status; `plans/` and `deferred/` were not used.

## Current source verified (source-verified)

**Catalog/identity**
- `src/farmbench/catalog/data/crops/cover_mix.json` — id, display name, GDD 0/25/750, Sep 1–Oct 5 window, null optimal, `interseed_allowed: true`, 70/16/7 lb/ac blend, 0.6 stand fraction, null fs25 rate, null yield/base price, 38 lb/ac N credit, 5000 ¢/ac service credit.
- `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `cover_mix`; `interseed_allowed` is true only for `cover_mix` across all crop JSON files.
- `src/farmbench/catalog/seed-populations.ts` — three rows (rye 18,000; crimson_clover 60,000; oilseed_radish 25,000), band 1M–5M, totals 2,395,000 planted / 1,437,000 final stand.
- `src/farmbench/catalog/data/grain-handling.json` — `cover_crop` class row with all moisture/drying/storage fields null.

**Engine loop**
- `src/farmbench/engine/phenology.ts#coverMixBiomassKgHa`, `#coverMixGddFraction`, `#coverMixStageForStand`, `#createCropStand`, `#gddForDay`, `#stageForGdd`, `#advanceCropStandTick`, `#effectiveGddForDay`, `#photoperiodFactor`.
- `src/farmbench/engine/agronomy.ts` — coverage biomass to `field.forageKgHa` (whole-field), `waterStressKyDiagnostics` live in observation/views/tools.
- `src/farmbench/engine/crop-operations.ts#applyCoverTermination` — biomass-scaled N credit + residue + seedbank + one-shot 5000 ¢/ac `postLedgerEntry` into `cash`/`other_income`, `serviceCreditPostedYearIndex`.
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` `terminate_cover` — clears zone stand, writes `priorCropHistory`; **does not post the service credit**.
- `src/farmbench/engine/scoring.ts#soilServiceCreditCents` + `scoreFarmRun` — credit is included in score when > 0.
- `src/farmbench/engine/intercropping.ts` — `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `intercropAlerts`, `INTERCROP_PROFILES.cover_mix` (4600 ¢/ac, 0.6 competition, 43 kg/ha N, full 6178 kg/ha forage at planting).
- `src/farmbench/engine/harvest.ts#harvestToInventory` — throws `UNSELLABLE_CROP` for `cover_crop` class / null base price.
- `src/farmbench/engine/crop-zones.ts#harvestZone` — throws `UNSELLABLE_CROP` for `cover_mix`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` — no sale path for a null-price cover lot.
- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix`, `#FINAL_PLANTING_DAYS.cover_mix = 278`, `#FINAL_PLANTING_VOID_FACTOR = 0.7`, `#finalPlantingCoverage`.
- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (no cover_mix entry), `#waterStressCropIdFor`, `#waterStressStageFor`.
- `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C.cover_mix = -8`, `#cropCoefficient`.
- `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.cover_mix = 0`, `#refinedRotationQualityFactor` (+2 %), `#rotationWeedPressure` (−0.05), `#rotationPathogenPressure`.
- `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `#residueFateCreditForBiomass`, `#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`.

**Tools/schema surface**
- `src/farmbench/tools/registry/observability.ts#get_crop_guide` (coverMixBulletin), `#get_field_status` (whole-field coverMix block), `#get_seed_population_guide` (via `registry/w3-read-tools.ts`).
- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` — 4 companion tools (orders 151–154).
- `src/farmbench/tools/registry/field-work.ts` — `terminate_crop` (order 15.2), `plant_field`, `harvest_field`.
- `src/farmbench/tools/registry-work-order-harvest.ts` — whole-field `UNPRICED_CROP` gate.
- `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`, `#coverTerminationEligible`, `#terminationAllowedForStand`, zoned fan-out.
- `src/farmbench/tools/registry-work-order-planting.ts` — `interseed` permission-only check; zoned planting fan-out; provisional seed cost.

## What was NOT verified

- No runtime probe of `invokeTool`, `runTick`, `applyCoverTermination`, or any dispatcher path.
- No `bun test`, no full check chain, no live model provider (correctly excluded per prompt).
- No second-season repeat run: repeatability is reasoned from `ROTATION_INTERVAL_YEARS.cover_mix = 0` and the one-shot watermark only.
- No golden/reference artifact evidence was used to establish current status.

## Defects found (see findings-and-fixes.md)

| ID | Severity | One-line |
| --- | --- | --- |
| F1 | High | Zoned `cover_mix` termination skips the 5,000 ¢/ac service credit; N credit is flat |
| F2 | High | Service credit is not gated by biomass; failed stand still pays 5,000 ¢/ac |
| F3 | Medium | `plant_intercrop` cover_mix has no growth curve, no history, no service credit |
| F4 | Medium | `plant_field` `interseed` flag is a no-op; no host crop check |
| F5 | Medium | Zoned cover_mix invisible in `get_field_status`; no termination alert |
| F6 | Medium | No `WATER_STRESS_KY` entry for cover_mix; ET-deficit overlay neutral |
| F7 | Medium | `plant_field` seed cost 0 for cover_mix without seed inventory |
| F8 | Medium | Zoned harvest lacks `UNPRICED_CROP` guard; `UNSELLABLE_CROP` throw mid-tick |
| F9 | Medium | `residueFate` removal seam has no live caller |
| F10 | Low | `ZONE_GDD_BASE_C` / `LEGUME_N_CREDIT_LB_AC` fallback drift |
| F11 | Low | Species population not published in `get_field_status` |
| F12 | Low | `get_crop_guide` shows grain stage ladder for cover_mix |
| F13 | Low | `serviceCreditPostedYearIndex` unvalidated; N credit stored in `yieldPerAcre` |

## Evidence-class tally

- source-verified: all catalog, engine, tool claims above.
- source-derived: population totals, 40-acre cash reconciliation, hashed seed blend rate (93 lb/ac), GDD maturity threshold (0.95 × 750 = 712.5 °C-days).
- committed-artifact: none used as primary evidence.
- historical: none used as primary evidence.
- runtime-probed: none.
