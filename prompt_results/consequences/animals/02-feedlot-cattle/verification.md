# Verification — feedlot cattle

## Fixed evidence setup

Seed `1` (repeats `2`/`3` not re-probed), ruleset `standard`, opening scenario "standard
diversified farm", observability `full`, detail `herd`, perturbation `baseline`,
difficulty `standard`, stance `pragmatist`, horizon 365 days (730 carry-over).

## Verified from source

- Opening livestock only `H-001` layer: `scenario.ts:228-242`; feedlot cap 60:
  `livestock-constants.ts:56-65`; CFO/open-lot facilities:
  `catalog/data/animals/animals.json:230-253`.
- Ration/water/thermal: `TMR_COMPONENTS` (`livestock-ration.ts:98`),
  `evaluateRation` (`:210`), `rationSwitchPenalty` (`:460`), `sizeWater` (`:490`),
  `assessBunkSpace` (`:743`), `heatIntakeFactor` (`:925`), `thermalBandsForDay` (`:1110`),
  `mitigateThermalLoad` (`:1065`).
- Pen/manure: `penConditionBand` (`livestock-husbandry.ts:1870`),
  `penConditionGainFactor` (`:1884`), `stockWaterOutage` (`:1893`),
  `penManureKgPerDay` (`grazing.ts:595`), `penManureZoneSpread` (`:642`),
  `manureHandlingEconomics` (`:769`), `consumeHerdIncidentTick` (`:1083`).
- Disease/treatment: `HERD_PATHOGENS` (`livestock-disease.ts:15`),
  `advanceHerdDisease` (`:188`), `vaccinateHerd` (`:361`), `recordTreatment`
  (`livestock-health.ts:143`), `withdrawalTicksRemaining` (`:174`),
  `feedHazardHealthFactor` (`:257`), `healthCoverageRiskFactor` (`:247`).
- Grade/refusal/queue: `beefCarcassGrade` (`livestock-processing.ts:296`),
  `beefCarcassGradeForHerd` (`:333`), `processorDeliveryAcceptance` (`:964`),
  `processorDailyCapacity` (`:75`), `processorSlotLedgerKey` (`:180`),
  `withProcessorSlotBooking` (`:227`), `applyLateSaleDiscountCents` (`:446`),
  `livestockSaleGate` (`livestock-sale-gate.ts:405`),
  `lotFoodSafetyBlock` (`:164`), `livestockResidueTest` (`:185`),
  `manageProcessorQueue` (`registry-livestock-depth.ts`).
- Score/NAV: `computeNav` (`scoring.ts:777`), `FORCED_LIQUIDATION_HAIRCUTS` (`:798`),
  `scoreFarmRun` (`:1028`).

## Not verified

- End-to-end dispatch and 365-day terminal state (runtime not authorized).
- Fire/spill animal consequences.
- Exact queue revenue at runtime.

## Queries used

`rg` over `src/farmbench` for ration/pen/manure/disease/grade/queue symbol groups; direct
reads of the files above.

## Evidence-class summary

| Class | Notes |
|---|---|
| source-verified | most claims with file:line above |
| committed-artifact | disease risk formula, movement cap, removal path |
| runtime-probed | 0 |
| historical | prior-audit only (none present) |

## Non-re-probed statement

Runtime was not re-probed; all bounds are source-derived arithmetic, not observed dispatcher behaviour.

## Enhancement pass

Re-verified in current source (source-verified):

- F-01: `finance/lifecycle-night.ts:51`; `enableDisposalCompounding` only at
  `livestock-husbandry.ts:54` (documented legacy/unread at `:50-53`, always-on at
  `:1667-1669`); `lat.md/livestock-systems.md:79` still says opt-in.
- F-02: `penCleaningDueDays` feedlot gate and null-bedding return
  (`care.ts:352-355`), shared `lastBedding*` clock for bedding/clean/pen_cleaning
  (`care.ts:561-563`), bedding debit `care.ts:467-473`, `penManureKgPerDay`
  (`grazing.ts:595-608`), `remove_manure` recording `clean`
  (`registry-livestock.ts:3171`).
- Opening state layer-only `H-001` (`scenario.ts:228-242`); feedlot cap 60
  (`livestock-constants.ts:60`); processor slot key/booking
  (`livestock-processing.ts:180,227`); sale gate (`livestock-sale-gate.ts:405`).

Not re-verified: end-to-end dispatch, 365-day terminal state and exact queue revenue
(runtime not authorized, not re-probed); fire/spill animal consequences.

Queries used: `grep` over `src/farmbench` for `enableDisposalCompounding`,
`advanceDisposalCompounding`, `penCleaningDueDays`, `penManureKgPerDay`,
`beddingStalenessPenaltyPerDay`, `removeManureLivestock`, `processorSlotLedgerKey`;
direct reads of `care.ts`, `grazing.ts`, `registry-livestock.ts`,
`livestock-husbandry.ts`, `finance/lifecycle-night.ts`.

Evidence-class summary: source-verified - both findings and the stage re-checks;
committed-artifact - the `lat.md` contract F-01 compares against; runtime-probed - 0;
historical - 0.
