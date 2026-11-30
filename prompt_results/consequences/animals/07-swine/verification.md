# Verification — swine

## Runtime limits

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain or provider was run. No authorized fixed-seed public-dispatcher probe exists in this audit, so no call list or hash is recorded. All conclusions below are source-derived from the current `src/` tree and shipped catalogs; economic viability and actual NAV figures remain unverified.

## Source checks performed

- Read the current prompt and `prompts/consequences/README.md`; read non-test `lat.md/` design docs (`livestock.md`, `livestock-systems.md`, plus the remediation/tool-catalog map they cite) and root `README.md`/`CHANGELOG.md` context.
- Read the current animal catalog row for `swine` and the engine anchors: `livestock-constants.ts` (`HERD_HOUSING_CAPS.swine = 100`), `herd-state.ts` (`HerdState`, `SpeciesDetailState`), `livestock-tick.ts` (`advanceHerdForTick`), `livestock-tick-helpers.ts` (`settleMortality`), `care.ts` (`careStatus`, `daysSinceFed`, `daysSinceWater`, `PEN_CLEANING_INTERVAL_DAYS`, `penCleaningDueDays`, `herdIsNeglected`, `recordCareTask`), `livestock-ration.ts` (`SPECIES_RATIONS`, `evaluateRation`, `herdRationStatus`, `BUNK_CM_PER_HEAD`, `assessBunkSpace`, `sizeWater`, `rationSwitchPenalty`, `assessFeedHazard`, `heatIntakeFactor`, `heatFactorForHerd`, `assessColdWetNewborn`, `assessCreepZone`, `cullPriceCurve`), `livestock-breeding.ts` (`advanceHerdGestation`, `BREEDING_WINDOWS`, `cullValueCents`), `livestock-growth.ts` (`advanceReproduction` — advisory only), `livestock-disease.ts` (`pathogensForHerd`, `advanceHerdDisease`, `herdQuarantined`, `vaccinateHerd`, `VACCINATION_MIN_INTERVAL_DAYS`, `neighbourIntroductionMultiplier`, `NEIGHBOUR_PRESSURE_CAP`), `livestock-husbandry.ts` (`herdDiscipline`, `applyPenRemediation`, `PEN_REMEDIATION_FEE_CENTS`), `grazing.ts` (`penManureKgPerDay`, `penManureZoneSpread`, `MANURE_CAPTURE_SHARE`, `DAILY_MANURE_KG_PER_HEAD`), `crop-zone-commit.ts` (`applyPenManureZoneSpread`), `compliance.ts` (`sweepMmpDeadlines`, `recordViolation`, `INSPECTION_FINE_CENTS`), `livestock-sale-gate.ts` (`livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES`, `livestockSaleEnablingTool`), `livestock-processing.ts` (`processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`, `PROCESSOR_CAPACITY_OVERFLOW`, `swineCarcassGrade`, `swineCarcassGradeForHerd`, `cullSettlementCents`, `auctionSale`, `DELIVERY_WELFARE_FLOOR`), `market-sale-paths.ts` (`gradeMultiplier`, `settledLotPriceCents`), `livestock-value.ts` (`removeHeadAndValue`, `processedLotProvenance`, `headAlreadyRemovedFromLot`), `ledger.ts` (`postLedgerEntry`), `scoring.ts` (`computeNav`, `forcedLiquidationNav`, `scoreFarmRun`), `clock.ts` (`advancePhase`), `observe.ts` (`buildObservation`).
- Confirmed live callers for the renewal anchor `swineCarcassGrade`/`swineCarcassGradeForHerd` at all three processing outlets; confirmed `herdRationStatus` is called by `get_herd_status`; confirmed `ClosedAnimalIdSchema` is exported. Confirmed `applyPenRemediation` has no tool/Night/observation caller (helper-only).

## Symbols verified (definition plus at least one live caller each)

`advanceHerdForTick`, `settleMortality`, `careStatus`, `daysSinceFed`, `daysSinceWater`, `penCleaningDueDays`, `herdIsNeglected`, `recordCareTask`, `evaluateRation`, `herdRationStatus`, `assessBunkSpace`, `sizeWater`, `rationSwitchPenalty`, `assessFeedHazard`, `heatFactorForHerd`, `assessColdWetNewborn`, `assessCreepZone`, `cullPriceCurve`, `advanceHerdGestation`, `advanceHerdDisease`, `herdQuarantined`, `vaccinateHerd`, `neighbourIntroductionMultiplier`, `penManureKgPerDay`, `penManureZoneSpread`, `applyPenManureZoneSpread`, `sweepMmpDeadlines`, `recordViolation`, `livestockSaleGate`, `livestockSaleEnablingTool`, `processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`, `swineCarcassGrade`, `swineCarcassGradeForHerd`, `cullSettlementCents`, `auctionSale`, `gradeMultiplier`, `removeHeadAndValue`, `chooseDisposalMethod`, `checkBarnHygiene`, `postLedgerEntry`, `computeNav`, `buildObservation`, `domainObservationAlerts`, `uniqueNoticeId`, `advancePhase`.

## Year-boundary and replay assertions

- `advancePhase` rolls the calendar with no reset of health, care ages, ration stamps, disease, quarantine, withdrawal, manure debt, mortality debt or carcass grade history: source-verified structurally.
- Replacement gilts or a split lot get fresh ids; prior disease/withdrawal records retire with the old herd (documented transfer only): source-verified.
- Seed/ruleset identity: seeds 1/2/3, `standard` ruleset, 365-day horizon (730 for persistent state) recorded as identity only; determinism follows the seeded streams but was not executed.

## Unverified items

- No runtime probe, so dispatch success, actual NAV figures, profitability, and lived timing of alerts are unverified by construction.
- Fire/spill consequences are absent from source; no claim about their behavior is made beyond the recorded gap.
- Dedicated paid pen-density recovery does not exist as a tool action; density relief via depopulate/cull or the opt-in hygiene round is the verified fallback.
