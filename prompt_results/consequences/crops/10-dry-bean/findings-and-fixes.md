# Findings and fixes — dry bean

## Critical

None source-verified as Critical in this source-only audit.

## High

### DB-H1 — 35 C drying-air ceiling for dry beans unenforced (cap is 60 C)
- Severity: High
- Finding: Prompt requires drying air below 35 C; source exposes `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` = 60 with `effectiveDryingAirTempC` / `heatDamageShare` generic helpers and no 35 C consumer for `dry_bean`.
- Fix: Add `DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` and enforce in `dryGrainLot`/`planDryerBatch` with bounded `heatDamageShare`; surface in pre-sale risk view.
- Positive regression: Dry below 35 C preserves grade with real fuel/shrink cost.
- Negative regression: Run air above 35 C; heat damage posts once and grade docks everywhere.

### DB-H2 — No dry-bean-specific pod-shatter timer
- Severity: High
- Finding: Skipped-harvest consequence relies on generic `src/farmbench/engine/timing-curves.ts#shatterLossFactor`; no `dry_bean` pod-shatter clock ties Oct 20 standing pods to integer lb loss and next-year field memory.
- Fix: Add bean shatter curve keyed to days past Oct 20 with clamp + integer lb settlement and residue state.
- Positive regression: Timely harvest avoids shatter loss.
- Negative regression: Omit harvest past Oct 20; shatter loss and consequential field persist into next year.

### DB-H3 — Sclerotinia spray window not bean-specific
- Severity: High
- Finding: Sunflower→dry-bean spread uses generic `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`; no Sclerotinia fungicide-timing gate links spray omission to bean grade/buyer refusal.
- Fix: Add Sclerotinia host group + spray-window factor consumed by `harvestQualityOverlay` and `maltingBarleyQuality`-style bean grade path.
- Positive regression: Clean rotation + timely spray lowers pressure and preserves grade.
- Negative regression: Follow sunflower and skip window; pressure downgrades lot at every buyer.

## Medium

### DB-M1 — 22% severe-moisture and splits/FM dock lack bean refusal table
- Severity: Medium
- Finding: Wet-lot path uses generic `safeStorageMoisture` / `mycotoxinRiskIndex` / `GRADE_DISCOUNTS`; no `dry_bean` 22% gate or splits/foreign-material dock table consumed by all outlets.
- Fix: Publish bean moisture/splits/FM discount rows and wire through `settledLotPriceCents` → settlement ticket.
- Positive regression: Harvest at target moisture earns higher grade.
- Negative regression: Harvest above 22% wet; dock/refusal at every outlet.

### DB-M2 — Overheat recovery is generic only
- Severity: Medium
- Finding: `heatDamageShare` / `dryingHeatDamageApplies` exist but no bean-specific recondition bound ties heat damage to residual dock.
- Fix: Clamp bean heat-damage recovery to one bounded step with residual discount.
- Positive regression: Correct drying preserves value.
- Negative regression: Overheat then recondition; residual dock remains, no free restoration.

## Low

### DB-L1 — Unharvested-residue state implicit
- Severity: Low
- Finding: Year-boundary field memory relies on generic stand/history; no explicit `dry_bean` residue flag aids agent diagnosis.
- Fix: Persist explicit residue flag surfaced in observation with enabling tool.
- Positive regression: Harvested field shows clean residue.
- Negative regression: Skipped harvest shows residue into next year.

## Verified as current (not findings)

- `dry_bean` catalog id, May 15–Jun 20 window, 1,100 GDD 10/30 C, `storage_sensitive` — `src/farmbench/catalog/data/crops/dry_bean.json`, `src/farmbench/catalog/schemas.ts#CROP_IDS`.
- `calibratedPlantingYieldFactor`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `soilTemperatureGate`, `crustingEmergenceLossFraction` — `src/farmbench/engine/timing-curves.ts`.
- `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate` — `src/farmbench/engine/phenology.ts`.
- `rotationPathogenPressure`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `harvestQualityOverlay` — `src/farmbench/engine/crop-quality.ts`.
- `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `effectiveGradeForLot` — `src/farmbench/engine/drying.ts`.
- `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk` — `src/farmbench/engine/storage-logistics.ts`.
- `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents` — `src/farmbench/engine/harvest.ts`.
- `GRADE_DISCOUNTS`, `settledLotPriceCents`, `contractFallbackPriceCents`, `contractSaleRefusal` — `src/farmbench/engine/market-sale-paths.ts`.
- `contaminationDowngrade` — `src/farmbench/engine/specialty-contracts.ts`; `CONTRACT_FALLBACK_FACTOR`, `contractSettlementMode` — `src/farmbench/engine/timing-curves.ts`.
- `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` — tools/runner/engine/scoring seams.
