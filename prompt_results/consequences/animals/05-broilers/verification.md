# Verification - broilers

## Run identity

Seed `1` (repeats `2`/`3` specified, not executed); ruleset requested `standard`, source resolves `realism_v1` unconditionally (`src/farmbench/engine/run-config.ts#resolveRunConfig`); observability `full`; livestock detail requested `herd`, source resolves `individual` (`#resolveLivestockDetail`); perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 for batch carry-over).

## Authorized probe evidence

**None.** Runtime was not re-probed: no probe is authorized for this prompt. No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher call were executed. No state hashes or seeded outcomes are claimed.

## Design library read in this session (committed-artifact)

`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md`, `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Prior reports in this folder were read as **historical** leads only.

## Source-derived checks (source-verified)

Broiler lifecycle and housing:
- `src/farmbench/engine/poultry.ts#BROILER_GROWOUT_DAYS` = 63; `#placeChicks` checks housing capacity but not `HERD_HOUSING_CAPS` when a housing is assigned (BR-02) and rewrites `daysSinceBirth`/`avgWeightKg` (BR-03).
- `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS.broiler` = 2,500; `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS.broiler` = 2,500 and `#HERD_MIN_CAPACITY_CAPS.broiler` = 300 (buy path).
- `src/farmbench/engine/housing.ts#checkHousingCapacity` returns `HOUSING_FULL` at capacity; `#isFenceDown`/`FENCE_DOWN` applies to paddocks, not broiler pens.
- `facility_broiler_confinement_barn` has `design_head_capacity` 120,000 (`src/farmbench/catalog/data/animals/animals.json`); `HerdState.facilityId` is written by `buy_livestock` but read nowhere in `src/farmbench/engine` - only `HousingState.facilityId` reaches manure management.

Ration, water and heat:
- `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` 21/42-day windows; `#broilerPhaseForAge`; `#evaluateRation` requires only the age-correct SKU; `#rationSwitchPenalty` 0.6 health/day for 7 days after an abrupt switch; `#assessBrooder` target `max(24, 33-floor(age/7)*3)`.
- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore(check_brooder)` writes `max(20, 33-min(10,age))`, cold from day 4 (BR-01); the mortality leg uses `herd.head` when no newborn cohort exists.
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` applies heat from 32 C, brooder penalty through age 21, phase-miss `0.6`, ration completeness, ammonia above 25 ppm, trough sizing and bunk space.
- `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` floor `0.7` at 38 C, clamped `0.35..1`; ventilation adds up to `0.12`.
- `src/farmbench/engine/livestock-husbandry.ts#ammoniaPpmForHerd` reads `predation.beddingConditionPct` (floor 40 from `predation.ts` Night decay); maximum at legal density is 16.7 ppm < 25 (BR-05).

Growth, mortality and disease:
- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.broiler` market 3.5 kg at 63 days; `#feedConversionAtWeight` max 2.16, below the 2.2 grade dock (BR-06).
- `src/farmbench/engine/livestock-reserves.ts#dailyMortality` integer head, rate capped at 1; `#conditionDrift`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` clamped debt `-0.999..0.999`.
- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` annual risk converted to daily, HPAI draw for layer/broiler behind `poultryHpaiDrawEnabled` (always passed true by `advanceHerdForTick`), 14-day quarantine; `#POULTRY_HPAI_ANNUAL_RISK` 0.001.
- `src/farmbench/engine/livestock-tick.ts` caps within-herd mortality at `0.0005`/night.

Processing, gate and settlement:
- `src/farmbench/engine/livestock-sale-gate.ts#BROILER_MIN_MARKET_DAYS` 49, `#BROILER_LATE_SALE_AFTER_DAYS` 14, maturity branch skipped only for `allowImmatureLiveSale === true`.
- `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`, `#processorDeliveryAcceptance`, `#processorDailyCapacity`, `#processorSlotLedgerKey`, `#withProcessorSlotBooking`, `#applyLateSaleDiscountCents` (5%).
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` A 0, B 0.1, C 0.28, processing 0.6.
- `src/farmbench/engine/market-system.ts#settleDueProcessing` settles `kind:'processing'` receivables once; pickup-miss reschedule happens in the livestock system, which runs earlier in `src/farmbench/engine/systems.ts`.
- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` prices live lb for `meat-chicken`; `markets.ts#send_to_processing` applies 0.72 dressing (BR-10).
- `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` `process_livestock` discards `gate.state` (BR-04).
- `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries` enforces single accounts and balanced postings; `#removeHeadAndValue` enforces the head/value sum invariant.
- `src/farmbench/engine/scoring.ts#collectRawSums` values livestock at `herd.valueCents` (BR-07).

Disposal and recovery:
- `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock`, `#advanceDisposalCompounding` (always on; cap 512 keys; charge `1,500*1.5^late` capped 30,000); `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` called by `finance-system.ts`.
- `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` runs only at Night and decays litter 2/night, expires the brooder stamp after 7 days, debits 2 health below 40% litter and 1 health for an out-of-band brooder.
- `src/farmbench/engine/predation.ts#chooseDisposalMethod` and `src/farmbench/tools/registry/predation.ts#predationToolEntries` (paid render/compost/bury, records disposal).
- `src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents`/`#advanceHerdIncidentsNight` are live in the Night pass; broiler is in `HERD_INCIDENT_SPECIES`; cleanup is `manage_livestock action=clean_incident` at 450c/point.

Observation:
- `src/farmbench/engine/observe-views.ts` merges `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`; `src/farmbench/engine/observe.ts#buildObservation` publishes them; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` emits the broiler heat-window alert.
- No finish/processing/late-sale observation exists (BR-08); `poultryAlerts` place/hatch rows lack `enablingTool` (BR-12).

## Replay / year-boundary assertions (derived, not executed)

- All aging and settlement clocks are absolute ordinals (`yearIndex*365+day`), so day 365 -> day 1 is continuous; no rollover code clears health, weight, phase, litter, mortality, disease, withdrawal, quarantine, disposal keys or movement history.
- A `PoultryBatchState` keeps its set/hatch/placement/molt stamps across rollover; `advanceLayerProgramNight` compares them with the current ordinal.
- A restock carries active health stamps to a replacement id (`migrateRetiredHerdStamps`); a new batch does not inherit a clean slate while the old herd's stamps survive on the reused id.
- Processing receivables carry `dueYearIndex`, so a pickup booked before rollover settles after it exactly once.
- The only age/weight reset is the action-level `placeChicks` reset (BR-03), not a year-boundary reset.

## Explicit non-re-probed statement

Runtime is not re-probed in this audit. No command was run against the engine, no public dispatcher call was made, no model provider was contacted, and no test, lint, typecheck or `lat check` was executed. Every claim above is source-verified or committed-artifact, or is explicitly labelled historical.
