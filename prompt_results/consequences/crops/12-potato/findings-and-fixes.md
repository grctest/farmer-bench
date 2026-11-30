# Findings and fixes — potato

## Critical

None source-verified as Critical in this source-only audit.

## High

### PO-H1 — Bruise-grade consumer missing for rough handling
- Severity: High
- Finding: Prompt requires stone/bruise downgrade with storability loss into price; machine scope (`headerCoversCrop`, `checkMachineConfigure`) is verified but no potato bruise state transition into `GRADE_DISCOUNTS`/`settledLotPriceCents` verified.
- Fix: Persist bruise pct on potato lots; consume in grade/storability and all contract outlets with bounded decay.
- Positive regression: Scoped planter + careful dig preserves No.1 with real machine cost.
- Negative regression: Generic digger/rough handling drives No.1 toward No.2/sample at every buyer.

### PO-H2 — Warm/wet cellar rot clock wiring incomplete
- Severity: High
- Finding: `potatoCureOutcome`, `rootCellarConditionMultiplier`, `rootHoldingWindowStatus`/`rootHoldingAlerts`, `produceHoldingLoss` exist, but 4–10 C / 90–95% RH band and 1–12% per-30-day decay lack a potato-explicit Night consumer tying warm/wet cellar to integer cwt loss and settlement.
- Fix: Add potato cellar Night clock consuming temperature/RH bands into bounded cwt loss and grade.
- Positive regression: Full cure + cool cellar preserves grade with labour/cellar cost.
- Negative regression: Skip cure or hold warm/wet; rot and decay reach `settledLotPriceCents`.

### PO-H3 — Mandatory next-season plow obligation not carried
- Severity: High
- Finding: Prompt requires next-season plow as required, not optional; no mandatory potato plow-obligation state verified across year boundary.
- Fix: Persist plow obligation on skipped-harvest/failed potato fields; block premium planting until satisfied; surface in observation.
- Positive regression: Compliant plow clears obligation at real cost.
- Negative regression: Skip harvest then skip plow; field remains consequential with cost next season.

## Medium

### PO-M1 — Solanaceous blight schedule generic only
- Severity: Medium
- Finding: Late-blight spread uses generic `rotationPathogenPressure` host groups + `potatoBlightPressure`/`diseaseInfectionPressure`; no solanaceous→potato spray-schedule binding verified.
- Fix: Add solanaceous host schedule + blight-spray window factor into field and lot pressure.
- Positive regression: Clean rotation + timely sprays lowers field and lot pressure.
- Negative regression: Follow solanaceous crop + skip sprays; blight downgrade at every buyer.

### PO-M2 — US No.1/No.2/sample refusal matrix not potato-explicit
- Severity: Medium
- Finding: Refusal relies on generic `GRADE_DISCOUNTS` + `contaminationDowngrade` + fallback 0.8; no potato No.1/No.2/sample bruise/blight table verified across `processor`/`food_hub`/`direct_csa`.
- Fix: Publish potato grade refusal table through `settledLotPriceCents` for all three outlets.
- Positive regression: Sound lots earn contract price.
- Negative regression: Bruised/blighted lots earn less or refused everywhere.

## Low

### PO-L1 — 7–14 day holding-life consumer generic
- Severity: Low
- Finding: `produceHoldingProfileForCrop`, `produceHoldingLoss`, `rootHoldingWindowStatus` exist but potato 7–14 day band has no potato-named consumer.
- Fix: Alias potato holding profile explicitly and surface in alerts.
- Positive regression: Timely sale avoids holding loss.
- Negative regression: Delayed sale accrues bounded holding loss.

## Verified as current (not findings)

- `potato` catalog id — `src/farmbench/catalog/schemas.ts#CROP_IDS`; `PLANTING_SLOPES.potato`, `soilTemperatureGate`, `calibratedPlantingYieldFactor`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `replantEconomics`, `CONTRACT_GATED_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` — `src/farmbench/engine/timing-curves.ts`.
- `createCropStand`, `stageForStandGdd`, `advanceStandDayWithClimate` — `src/farmbench/engine/phenology.ts`.
- `potatoBlightPressure`, `potatoBlightQuality`, `potatoCureOutcome`, `potatoFieldCureForecast`, `rotationPathogenPressure`, `advanceStoredCropQuality`, `harvestQualityOverlay`, `rootFrostExposureLossPct`, `rootHoldingWindowStatus`, `rootHoldingAlerts`, `rootCellarConditionMultiplier`, `produceHoldingLoss` — `src/farmbench/engine/crop-quality.ts`.
- `headerCoversCrop`, `checkMachineConfigure` — `src/farmbench/engine/machinery.ts`.
- `harvestToInventory` — `src/farmbench/engine/harvest.ts`; `binMixingSpoilageShare` — `src/farmbench/engine/storage-logistics.ts`.
- `GRADE_DISCOUNTS`, `settledLotPriceCents`, `contractFallbackPriceCents` — `src/farmbench/engine/market-sale-paths.ts`; `SPECIALTY_PROGRAMME_TERMS`, `contaminationDowngrade` — `src/farmbench/engine/specialty-contracts.ts`.
- `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`.
