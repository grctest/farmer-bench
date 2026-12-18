# Verification - swine

## Run identity

- Seed `1`; repeats `2` and `3` specified but not executed (no runtime probe authorized).
- Ruleset: prompt default `standard`; source truth is `realism_v1` only
  (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: canonical opening (`src/farmbench/engine/scenario.ts#buildStartingState`,
  one layer herd `H-001`; swine must be bought).
- Observability `full`; livestock detail requested `herd` (source default `individual`);
  perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days
  (730 for persistent herd/carcass state).
- Committed artifact: no probe output, no test output. Runtime is **not** re-probed.

## Evidence base read in this session

Design docs (**committed-artifact**): `lat.md/lat.md`, `livestock.md`,
`livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`nutrient-herd-detail.md`, `invariants.md`, `scoring.md`, `state-model.md`, `catalog.md`,
`environmental-systems.md`, `compliance-trade.md`, `community-welfare.md`,
`finance-night.md`, `persistence.md`, `scheduler.md`, `architecture.md`, `design-decisions.md`,
plus root `README.md` and `CHANGELOG.md`.

Source (**source-verified**), by chain:

- Catalog and identity: `src/farmbench/catalog/data/animals/animals.json` (swine row and
  manure facilities), `src/farmbench/catalog/schemas.ts` (`ANIMAL_IDS`,
  `ClosedAnimalIdSchema`, `AnimalDefinitionSchema`, `ManureFacilityDefinitionSchema`),
  `src/farmbench/engine/calibrated-livestock.ts` (`normalizeLivestockSpeciesId`,
  `livestockRoleForHerd`, `SPECIES_LIFECYCLE_BASELINES`).
- Herd state and caps: `src/farmbench/engine/state/herd-state.ts` (`HerdState`),
  `src/farmbench/engine/livestock-constants.ts` (`HERD_HOUSING_CAPS`,
  `MAX_SOW_HEAD`, `MANURE_HANDLING_CENTS_PER_HEAD_DAY`),
  `src/farmbench/engine/state/invariants-livestock.ts` (`assertLivestock`).
- Health settlement: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`, `#herdSufficiency`,
  `#waterAvailabilityForHerd`, `src/farmbench/engine/care.ts#careStatus`,
  `#daysSinceFed`, `#daysSinceWater`, `#PEN_CLEANING_INTERVAL_DAYS`, `#penCleaningDueDays`,
  `#herdIsNeglected`.
- Ration and water: `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`,
  `#evaluateRation`, `#herdRationStatus`, `#BUNK_CM_PER_HEAD`, `#assessBunkSpace`,
  `#sizeWater`, `#rationSwitchPenalty`, `#FEED_HAZARD_CODES`, `#assessFeedHazard`,
  `#heatIntakeFactor`, `#heatFactorForHerd`, `#assessColdWetNewborn`, `#assessCreepZone`,
  `#cullPriceCurve`.
- Breeding and piglets: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`,
  `#BREEDING_WINDOWS`, `#cullValueCents`, `#DEFAULT_CULL_WEIGHT_KG`;
  `src/farmbench/engine/livestock-growth.ts#advanceReproduction`,
  `#REPRODUCTION_CURVES`, `#weightAtAgeKg`, `#weanEligibility`, `#weanedSaleProductId`,
  `#weanedHeadPremiumCents`.
- Disease and biosecurity: `src/farmbench/engine/livestock-disease.ts#pathogensForHerd`,
  `#advanceHerdDisease`, `#herdQuarantined`, `#vaccinateHerd`,
  `#withinHerdContactFactor`, `#neighbourIntroductionMultiplier`;
  `src/farmbench/tools/livestock/registry-livestock-followups.ts`.
- Manure and spread: `src/farmbench/engine/grazing.ts#penManureKgPerDay`,
  `#penManureZoneSpread`, `#MANURE_CAPTURE_SHARE`, `#DAILY_MANURE_KG_PER_HEAD`,
  `#manureHandlingEconomics`; `src/farmbench/engine/manure-management.ts`
  (`manureManagementStatus`, `manureStorageAnimalUnits`); `src/farmbench/engine/compliance.ts`
  (`sweepMmpDeadlines`, `recordViolation`); `src/farmbench/engine/crop-zone-commit.ts`
  (`applyPenManureZoneSpread`); `src/farmbench/engine/manure-storage.ts`
  (`advanceManureStorageNight`, `manureReconciliation`, `drawManureFromStorage`);
  `src/farmbench/tools/registry/manure.ts#applyManure`.
- Sale and processing: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`,
  `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`;
  `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`,
  `#processorCapacityGate`, `#swineCarcassGrade`, `#swineCarcassGradeForHerd`,
  `#cullSettlementCents`, `#auctionSale`, `#DELIVERY_WELFARE_FLOOR`,
  `#PROCESSOR_CAPACITY_OVERFLOW`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`.
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`;
  `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`;
  `src/farmbench/engine/market-system.ts#settleDueProcessing`.

## Source-derived checks (all pass unless noted)

| Check | Result |
|---|---|
| `HERD_HOUSING_CAPS.swine` (100) equals buy-side `HERD_CAPACITY_CAPS.swine` | PASS (both 100) |
| Catalog swine `daily_manure_kg_per_head` equals `DAILY_MANURE_KG_PER_HEAD.swine` | PASS (1.5) |
| Swine is in `HERD_INCIDENT_SPECIES` (fire/seeded incident) | PASS |
| `penCleaningDueDays` has no species guard (prior SW-02) | PASS (resolved) |
| `advanceDisposalCompounding` charges per Night, not once per death (prior SW-01) | PASS (resolved) |
| Swine carcass grade reaches both processor outlets | PASS (`send_to_processing`, `processor_delivery`, `process_livestock`) |
| Pork product sale applies the persisted lot grade | PASS (`worstGrade` over lots) |
| Pork product sale applies the lot's carried welfare after herd removal | **FAIL** (SW-03) |
| Creep loss cohort equals the litter | **FAIL** (SW-01; uses `herd.head` fallback) |
| Manual birth keeps the dam's age clock | **FAIL** (SW-02; sets 0) |
| Water `test` ignores caller nitrate/salinity | **FAIL** (SW-04) |
| `remove_manure` cost is independent of caller `storageDays` | **FAIL** (SW-05) |
| Both live-head cull outlets apply the same welfare multiplier | **FAIL** (SW-06) |
| `processor_delivery` refuses unweighed swine like `send_to_processing` | **FAIL** (SW-07) |
| `livestockRoleForHerd` has a live caller | **FAIL** (SW-08) |
| Swine manure handling obligation is never dropped | **FAIL when cash is short** (SW-09) |
| Bunk status agrees with the Night penalty | **FAIL when no bunk width** (SW-10) |
| `sharedWater` contact is passed by the tick | **FAIL** (SW-11) |
| Manure overflow reaches a field, water or neighbour | **FAIL** (SW-12) |
| Housing condition affects capacity/welfare/repair | **FAIL** (SW-13) |
| `facilityId` is advertised on `buy_livestock` | **FAIL** (SW-14) |

## Authorized probe evidence

None. No probe was authorized, so no `execute` call, dispatcher call, test, lint, typecheck,
`lat check`, full check chain or live provider was run. `runtime-probed` claims: zero.

## Replay / year-boundary assertions to run when a probe is authorized

1. Buy swine with seed 1, record `herdId`, feed and water; advance to day 365 and assert
   `care.lastFedYearIndex/Day`, `feedLot.lastRationChange*`, `treatments[].startedTick`,
   `disease.daysRemaining`, `manureKg`, `tickMortalityDebt` are unchanged across rollover
   (same values, not reset).
2. Treat and sell across the boundary: assert `WITHDRAWAL_ACTIVE` before rollout and after,
   until the absolute tick passes.
3. Farrow with a cold creep zone: assert the head loss is bounded by the litter, and that
   `get_herd_status`/notices disclose the risk before the loss.
4. Manual `parturition`: assert `daysSinceBirth` does not decrease and that no per-night creep
   loss repeats beyond the litter.
5. Process a low-welfare pork lot, remove the herd, sell the lot: assert the carried welfare
   score prices the sale.
6. `remove_manure` with `storageDays` 1 and 30 on the same pool: assert the same charge for the
   same removed mass.
7. `cull_livestock` vs `manage_livestock sell` on the same low-welfare herd: assert the same
   settlement multiplier.
8. `processor_delivery` and `send_to_processing` on unweighed swine: assert both refuse; after
   weighing, two same-day deliveries must not overbook one slot day.
9. Replay the same seed and assert the state hash chain is identical
   (`tests/unit/consequence-single-mode-determinism.test.ts` is the existing pattern); the
   ledger must balance and `finance.cashCents` must equal the ledger cash after every phase.

## Explicit non-re-probed statement

Runtime behavior was not re-probed in this audit. No tests, lint, typecheck, `lat check`, full
checks, live model providers or dispatcher probes were executed. All findings are source-derived
and every numeric example is arithmetic over committed catalog constants, labelled provisional
where the catalog marks it estimate/low.
