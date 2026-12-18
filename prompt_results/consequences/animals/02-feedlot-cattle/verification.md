# Verification - feedlot cattle

## Run identity

Seed `1`; repeats `2`/`3` and the 730-day carry-over horizon are specified by the prompt but **not
executed** (no runtime authorized). Ruleset `standard` per the prompt; source note:
`src/farmbench/engine/run-config.ts#resolveRunConfig` hard-resolves `realism_v1`, and
`#resolveLivestockDetail` resolves `individual` when no override is supplied. Observability
`full`; livestock detail `herd` per the prompt default, with `individual` covered as a secondary
read. Perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365.

## Design library read in this session

`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/nutrient-herd-detail.md`,
`lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
`lat.md/scheduler.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/state-model.md`,
root `README.md`, `CHANGELOG.md` (committed-artifact). `lat.md/tests/**` and `lat.md/.cache/**`
excluded as required.

## Source-derived checks (read, not executed)

Livestock / feedlot core:

- `src/farmbench/catalog/data/animals/animals.json` - `feedlot` row (0-60, pen, 10 kg/40 L,
  20 kg manure, 120,000 c/head, products `graded-carcass`/`manure`) and the two beef manure
  facilities (committed-artifact).
- `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` - feedlot 60.
- `src/farmbench/engine/scenario.ts#LIVESTOCK` - only `H-001` layer at opening.
- `src/farmbench/engine/livestock.ts#createLivestockSystem`, `#updateLivestock`,
  `#settleHerdBookValue`; `livestock-tick.ts#advanceHerdForTick`,
  `livestock-tick-helpers.ts#herdSufficiency`, `#settleMortality`, `#waterAvailabilityForHerd`,
  `#dailyMortality` consumer.

Ration, water, thermal:

- `livestock-ration.ts#SPECIES_RATIONS` (feedlot: cattle-grain + hay, silage substitute),
  `#evaluateRation`, `#rationSwitchPenalty`, `#assessBunkSpace`, `#sizeWater`,
  `#heatIntakeFactor`, `#heatFactorForHerd`, `#thermalBandsForDay`, `#mitigateThermalLoad`,
  `#shelterThermalRelief`, `#cattlePhaseForAgeDays`, `#cattlePhaseGainFactor`.
- `livestock-reserves.ts#allocateProportionalShares` (live), `#allocateSequentialShares`
  (deprecated alias, no live caller), `#hungerTierForShare`, `#thirstTierForShare`,
  `#conditionDrift`, `#dailyMortality`, `#reserveAlerts`.
- `livestock-husbandry.ts#herdDiscipline`, `#penConditionBand`, `#penConditionGainFactor`,
  `#stockWaterOutage`, `#ammoniaPpmForHerd`, `#assessTreatmentPrecision`, `#applyPenRemediation`.

Housing, manure, disease:

- `housing.ts#HOUSING_KINDS`, `#HOUSING_GUIDE_MATRIX`, `#checkHousingCapacity`, `#HOUSING_FULL`,
  `#FENCE_DOWN`.
- `grazing.ts#penManureKgPerDay`, `#penManureZoneSpread`, `#manureHandlingEconomics`;
  `crop-zone-commit.ts#applyPenManureZoneSpread` (no live caller found);
  `manure-storage.ts#advanceManureStorageNight`, `#removeManureFromPool`;
  `tools/registry/manure.ts#manureToolEntries` (`apply_manure`).
- `livestock-disease.ts#HERD_PATHOGENS`, `#advanceHerdDisease`, `#vaccinateHerd`,
  `#herdQuarantined`, `#neighbourIntroductionMultiplier`, `#withinHerdContactFactor`.
- `livestock-health.ts#deriveClinicalSick`, `#treatmentFailedFromState`,
  `#clinicalRecoveryComplete`, `#recordTreatment`, `#withdrawalTicksRemaining`,
  `#checkLivestockSaleAllowed`.
- `livestock-cohorts.ts#advanceAnimalsSeir`, `#withinHerdIncidencePct`, `#saleGateForHerd`,
  `#cullClassForHerd` (feedlot readiness), `#isFullTableSpecies`.
- `herd-health-programme.ts#HEALTH_TASKS`, `#runHealthDiagnostic`, `#dueHealthTasks`,
  `#healthProgrammeCoverage`.

Welfare, sale, processing, settlement:

- `livestock-welfare.ts#herdWelfare`, `#welfareBand`, `#welfarePremiumMultiplier`,
  `#welfareIndex`, `#transportWelfare`.
- `livestock-processing.ts#beefCarcassGrade`, `#beefCarcassGradeForHerd`,
  `#processorDeliveryAcceptance`, `#processorCapacityGate`, `#processorDailyCapacity`,
  `#withProcessorSlotBooking`, `#processorSlotLedgerKey`, `#applyLateSaleDiscountCents`,
  `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`.
- `market-sale-paths.ts#gradeMultiplier`, `#settledLotPriceCents`.
- `livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockResidueTest`,
  `#LIVESTOCK_SALE_GATE_CODES`.
- `food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#lotWithdrawalProbe`.
- `tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`, `#manageLivestockDepth`
  (`auction`, `processor_delivery`); `registry-livestock.ts#manageLivestock`, `#sellLivestock`,
  `#waterLivestock`, `#removeManureLivestock`, `#liveHeadSaleGateBlock`,
  `#MANAGE_LIVESTOCK_ACTIONS`; `registry-livestock-sales.ts#buyLivestock`,
  `#sellLivestockProduct`.
- `markets.ts#marketsToolEntries` (`send_to_processing` order 66, `sell_product` order 52);
  `animal-care.ts#animalCareToolEntries` (`cull_livestock` 92, `process_livestock` 92.5).
- `livestock-value.ts#removeHeadAndValue`, `#livestockSaleBookValueEntries`,
  `#livestockWriteOffEntries`; `ledger.ts#postLedgerEntry`;
  `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`,
  `zone-observability.ts#livestockNavValueCents`.
- `observe.ts#buildObservation`, `#HerdObservation`; `observe-alerts.ts#domainObservationAlerts`,
  `#herdRationProjection`, `NOTICE_TOOL_BY_CODE`; `care.ts#careStatus`, `#penCleaningDueDays`.

## Authorized probe evidence

**None.** No dispatcher probe was authorized for this run, and none was executed. There are no
probe calls or hashes to record.

## Replay / year-boundary assertions (source-derived)

- `clock.ts#advancePhase` rolls day 365 to `yearIndex + 1, day 1` without touching herd or lot
  state; no day-365 path clears disease, withdrawal, quarantine, pen condition, manure, test
  results or removal history.
- Absolute-day comparisons (`absoluteRunDay`, `absoluteDueDay`) keep quarantine, vaccination
  expiry, scheduled processing receivables and paused work orders correct across the rollover.
- `extendedSystems.processorSlotLedger`/`processorDeliveryUsage` keys embed year and day; replay
  of the same day reads the same key. (The key is the booking day - FL-02 - not the pickup day.)
- Once-keys (`postOnceKeyedLedgerEntry`) and persisted marker maps make a replayed
  clean/remediate/overtime/evasion/residue action a no-op rather than a second posting.
- Disposal compounding uses night-scoped keys (`...@<clockOrdinal>`), so a Night re-run posts
  nothing and the next Night posts the growing charge - except when the herd row is removed
  (FL-09).
- `herdIdHighWater` prevents herd-id reuse after a sale, so genetics/movement history cannot be
  attributed to a later herd under the same id.

## Explicit non-re-probed statement

No test, lint, typecheck, `lat check`, full check, golden regeneration, provider call or live
model run was executed. Seeded draws, cash amounts, NAV values, welfare scores and processor
outcomes in this report are derivations from published constants and code paths, never observed
runtime results. Claims are labelled source-verified, committed-artifact, historical or (none)
runtime-probed.
