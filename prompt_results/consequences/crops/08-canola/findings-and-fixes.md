# Findings and fixes — canola (`canola`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and paired regressions.

## F-CA-01 — Medium: no canola-specific crusting alert names the replant floor

**Finding.** Crusting and replant mechanics are live (`src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `#calibratedPlantingSoilTempGate`, `#replantTriggered` at the published stand floor with `seedPopulationForCrop` publishing the canola target), but no alert surfaces the small-seed crust risk against the 0.65 baseline with a deadline and resolving tool before the stand is lost. Gate 6 therefore rests on generic frost/window alerts for this failure class. Evidence class: source-verified.

**Fix.** Add a crust/emergence alert in `observe-alerts.ts` keyed to the calibrated soil-temperature gate and crust-loss share, with `plant_field` (replant) as `enablingTool`, disclosed before the final planting day.

**Negative regression.** Plant into a cold/cloddy seedbed with rain and assert the crust alert fires with field id, severity, deadline, and replant enabler before stand death.

**Positive regression.** Plant in the optimum-window fine seedbed and assert no crust alert fires and no replant is charged.

## F-CA-02 — Low: advisory lodging alias must not be cited as live settlement

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` is a pure calculator with no production settlement caller; live lodging is `src/farmbench/engine/yield.ts#lodgingStressFactor` in the agronomy-to-harvest pass. Citing the alias as a canola loss mechanic overstates coverage. Evidence class: source-verified.

**Fix.** Cite only `lodgingStressFactor` as the live lodging seam; retain the cross-reference note and never route harvest settlement through the alias.

**Negative regression.** Call `lodgingLossFactor` alone and assert no persisted stand/lot/NAV change.

**Positive regression.** Lodge a stand through a full pass and assert the realised lot is reduced via `lodgingStressFactor`.

## Resolved since prior audit

- Prior High (pod shatter with no dedicated mutation/alert): resolved — `src/farmbench/engine/crop-quality.ts#canolaShatterPct` is now a dedicated bounded exposure curve called in `crop-completion-harvest.ts` (quantity + grade fold) and in `observe-alerts.ts` (shatter-risk alert), verified live in current source.
- Prior legume-credit concern: verified resolved and holding — canola is absent from `LEGUME_N_CREDIT_LB_AC` so `legumeNCreditForCrop('canola')` returns 0, and `rotationQualityCreditEligibleSuccessor('canola')` is false via `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`; a broad oilseed-category match was not found.
- Prior `fs25_boosted` concern: verified resolved — pollination is live via `pollinationSensitivity`/`pollinationSensitivityForEffect` consumed by harvest quality, not a catalog-only claim.
- Prior 0.65-stand/5.5-lb-rate concern: verified resolved — the stand fraction enters realised yield and `seedPopulationForCrop` publishes the per-acre target; no row-crop default substitution found.

## Verified as current (not findings)

`legumeNCreditForCrop` (0 for canola), `rotationQualityCreditEligibleSuccessor` (false), `pollinationSensitivity`, `beeHazardYieldFactor`, `canolaShatterPct`, `rotationPathogenPressure`, `createCropStand`, `applyCropWorkOrderCompletion`, `harvestToInventory`, `headerMismatchOutcome`, `combineLossFromSettings`, `grainHandlingCropIdFor` (canola oilseed profile, safe 8–10%, test weight 50), `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `settledLotPriceCents`, `buildSettlementTicket`, `advancePestPressure`, `advanceWeedSeedbank`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, dispatcher idempotency.
