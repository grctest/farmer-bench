# Findings and fixes — canola (spring type)

Severity follows the shared consequence contract: Critical (state corruption/money mint/core-loop), High (major missing consequence or exploitable bypass), Medium (partial mechanic/hidden state), Low (document drift).

## F-CA-01 — High — Pod shatter/seed drop has no dedicated mutation or alert

**Finding.** Delayed canola harvest is priced only by the generic `shatterLossFactor(moisturePct, daysDelayed)` (`engine/timing-curves.ts:697`) called once at harvest (`engine/crop-completion-harvest.ts:573`). No stand field accumulates pod shatter or seed drop with exposure, no Night caller progresses it, and no `observe-alerts.ts` warning names a shatter deadline or enabling tool for canola. A field left standing past the Aug 15 harvest end carries no worsening persisted consequence until the day it is cut.

**Fix.** Add a bounded exposure-driven `shatterPct` to the canola stand progressed by the Night/weather pass, fold it into `applyHarvestCompletion` as a quantity and grade-ceiling factor alongside the generic shatter factor, and publish a pod-shatter risk alert with the harvest work order as `enablingTool`.

**Positive regression.** Timely Jul 25–Aug 15 harvest vs a 14-day-delayed harvest under the same seed shows a persisted quantity/grade gap for the delayed lot at real harvest cost.

**Negative regression.** A same-day harvest shows `shatterPct = 0` and no alert; a caller-supplied "no shatter" label without timely harvest cannot clear the persisted share.

## F-CA-02 — Medium — No canola-specific crusting alert names the replant floor

**Finding.** The crusting and replant mechanics are live (`engine/timing-curves.ts#crustingEmergenceLossFraction`, `#calibratedPlantingSoilTempGate`, `#replantTriggered` at 270,000 plants/acre with `seedPopulationForCrop` publishing the canola target), but no alert surfaces the small-seed crust risk against the 0.65 stand baseline with a deadline and resolving tool before the stand is lost. Gate 6 therefore rests on generic frost/window alerts.

**Fix.** Add a crust/emergence alert in `engine/observe-alerts.ts` keyed to the calibrated soil-temperature gate and crust loss share, with `plant_field` (replant) as `enablingTool`, disclosed before the final planting day 115.

**Positive regression.** A crusted planting raises the alert and a paid replant restores the stand at charged seed cost with residual loss.

**Negative regression.** An optimum-window fine-seedbed planting raises no crust alert and pays no replant.

## F-CA-03 — Low — Advisory alias must not be cited as live settlement

**Finding.** `engine/timing-curves.ts#lodgingLossFactor` is a published pure calculator with no production settlement caller; the live lodging channel is `engine/yield.ts#lodgingStressFactor` in the agronomy-to-harvest pass. Citing the alias as a canola loss mechanic overstates coverage.

**Fix.** Keep the alias but cite only `lodgingStressFactor` as the live lodging seam; retain the cross-reference note and do not route harvest settlement through the alias.

**Positive regression.** A lodged stand loses yield through `lodgingStressFactor` in the realised lot.

**Negative regression.** Calling `lodgingLossFactor` alone leaves state unchanged; no test or tool claims it as a live multiplier.

## Verified as current (not findings)

- Legume exclusion holds on both surfaces: canola is absent from `LEGUME_N_CREDIT_LB_AC` (`engine/crop-zones.ts:170`, so `legumeNCreditForCrop('canola')` returns 0) and `rotationQualityCreditEligibleSuccessor('canola')` is false via `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` (`engine/crop-quality.ts:619`), blocking the +2% bonus after soybean/alfalfa/`cover_mix`.
- `fs25_boosted` pollination is live at 0.5 for canola (`engine/bees.ts#CROP_POLLINATION`, `#pollinationSensitivity`, `#pollinationFactor`), consumed by harvest quality.
- The 0.65 `typical_final_stand_fraction` enters realised yield (`engine/crop-completion.ts:888`) with the per-acre target published (`seedPopulationForCrop` final-stand seeds/acre); the 5.5 lb/ac rate is validated, not replaced by a row-crop default.
- Oilseed self-heating fires on shared grain/oilseed constants with nightly shrink, mycotoxin index toward `sample`, and mixing spread (`engine/storage-logistics.ts#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binMixingSpoilageShare`, `#binSpoilageLossBu`).
- Unsigned canola takes the priced 0.8x `spot_fallback`, not a hard refusal (`engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`); the `canola_oil` IP programme gates its 120¢/bu premium on filed oil evidence (`engine/specialty-contracts.ts:877`, `#identityPreservedSettlementCents`).
- Bushel settlement is consistent: `canola.json#base_price.unit = 'bu'` at 1,050¢/bu against the 60 bu/ac ceiling; no pound conversion anywhere on the path.
- Frost stand failure, replant economics, `beeHazardYieldFactor`, settlement tickets, replay dedup and `assertStateInvariants` all have current source callers.
