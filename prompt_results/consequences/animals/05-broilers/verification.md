# Verification — broilers

## Execution limits

No runtime probe was run. No dispatcher call was authorized. No tests, lint, typecheck, `lat check`, full check chain or live provider was executed. Nothing was written outside `prompt_results/consequences/animals/05-broilers/`. All results are **source-verified** or **committed-artifact**; no claim is labelled `runtime-probed`.

## Source checks performed

- Read the current prompt and `prompts/consequences/README.md`; read non-test `lat.md/` design docs (`livestock.md`, `livestock-systems.md`, plus the remediation/tool-catalog map they cite) and root `README.md`/`CHANGELOG.md` context.
- Read the current animal catalog row for `broiler` and the engine anchors: `poultry.ts` (`registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `BROILER_GROWOUT_DAYS`, `poultryAlerts`, `poultryNextActions`), `housing.ts` (`checkHousingCapacity`, `HOUSING_FULL`), `livestock-ration.ts` (`BROILER_PHASES`, `broilerPhaseForAge`, `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `sizeWater`, `thermalBandsForDay`, `heatIntakeFactor`, `herdRationStatus`), `species-husbandry.ts` (`SPECIES_CHORES`, `performSpeciesChore`, `advanceSpeciesChoresNight`, `speciesChoreAlerts`), `livestock-husbandry.ts` (`herdDiscipline`, `ammoniaPpmForHerd`, `disposalCompoundCharge`, `advanceDisposalCompounding`, `disposalCompoundingPreview`), `livestock-disease.ts` (`advanceHerdDisease`, `neighbourIntroductionMultiplier`, `herdQuarantined`), `livestock-growth.ts` (`weightAtAgeKg`, `feedConversionAtWeight`), `livestock-processing.ts` (`meatChickenGrade`, `applyLateSaleDiscountCents`, `PROCESSOR_LATE_SALE_DISCOUNT_SHARE`, `processorSlotLedgerKey`, `processorBookedHead`, `withProcessorSlotBooking`, `processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`), `livestock-sale-gate.ts` (`livestockSaleGate`, `BROILER_MIN_MARKET_DAYS`, `BROILER_LATE_SALE_AFTER_DAYS`, `LIVESTOCK_SALE_GATE_CODES`), `food-safety.ts` (`lotConsumptionBlock`, `UNSOUND_LOT_GRADES`), `livestock-value.ts` (`removeHeadAndValue`, `processedLotProvenance`, `headAlreadyRemovedFromLot`), `ledger.ts` (`postLedgerEntry`), `scoring.ts` (`computeNav`, `forcedLiquidationNav`, `scoreFarmRun`), `clock.ts` (`advancePhase`), `observe.ts` (`buildObservation`), `observe-alerts.ts` (`domainObservationAlerts`).
- Confirmed live callers for every renewal anchor: `applyLateSaleDiscountCents` in `markets.ts`, `animal-care.ts`, `registry-livestock-depth.ts`; `withProcessorSlotBooking` in `markets.ts` and `registry-livestock-depth.ts`; `meatChickenGrade` with state-derived FCR in all three processing outlets; `herdRationStatus` in `foundation.ts` `get_herd_status`; `disposalCompoundingPreview` in `foundation.ts`; `neighbourIntroductionMultiplier` in `livestock-tick.ts`.

## Symbols verified (definition plus at least one live caller each)

`registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `poultryAlerts`, `poultryNextActions`, `checkHousingCapacity`, `BROILER_PHASES`, `broilerPhaseForAge`, `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `sizeWater`, `thermalBandsForDay`, `heatIntakeFactor`, `herdRationStatus`, `performSpeciesChore`, `advanceSpeciesChoresNight`, `speciesChoreAlerts`, `herdDiscipline`, `ammoniaPpmForHerd`, `disposalCompoundCharge`, `advanceDisposalCompounding`, `disposalCompoundingPreview`, `advanceHerdDisease`, `neighbourIntroductionMultiplier`, `herdQuarantined`, `weightAtAgeKg`, `feedConversionAtWeight`, `meatChickenGrade`, `applyLateSaleDiscountCents`, `processorSlotLedgerKey`, `processorBookedHead`, `withProcessorSlotBooking`, `processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`, `livestockSaleGate`, `livestockSaleEnablingTool`, `lotConsumptionBlock`, `removeHeadAndValue`, `chooseDisposalMethod`, `postLedgerEntry`, `computeNav`, `buildObservation`, `domainObservationAlerts`, `checkBarnHygiene`, `careStatus`, `herdIsNeglected`, `settleMortality`, `advanceHerdForTick`, `advancePhase`.

## Year-boundary and replay assertions

- `advancePhase` rolls `yearIndex`/`day` with no reset of `HerdState`, litter, disease, withdrawal, quarantine, mortality debt or removal history: source-verified structurally.
- Disposal and slot-ledger single-writer keys (`disposalCompoundedMovementIds`, `processorSlotLedgerKey`) guard against double posting across Night re-runs and replay: source-verified.
- Seed/ruleset identity: seeds 1/2/3, `standard` ruleset, 365-day horizon (730 for carry-over) recorded as identity only; determinism follows the seeded streams but was not executed.

## Unverified items

- No runtime probe, so dispatch success, actual NAV figures, profitability, and lived timing of alerts are unverified by construction.
- Fire/spill consequences are absent from source; no claim about their behavior is made beyond the recorded gap.
- Disposal compounding behavior under `standard` is unverified beyond the no-op plus preview readout; the opt-in path was not executed.
