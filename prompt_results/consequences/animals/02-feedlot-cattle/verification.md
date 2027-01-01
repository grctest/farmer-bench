# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree for
`prompts/consequences/animals/02-feedlot-cattle.md`.

## Method

- **Source-first**: read the current animal catalog (`animals.json`), the livestock
  implementation (`livestock-*.ts`, `grazing.ts`, `housing.ts`, `care.ts`,
  `food-safety.ts`, `livestock-sale-gate.ts`, `observe*.ts`, `scoring.ts`) and the
  tool handlers (`tools/livestock/*`, `tools/registry/animal-care.ts`,
  `tools/registry/markets.ts`, `tools/registry/predation.ts`,
  `tools/registry/water-operations.ts`, `tools/registry/housing.ts`) before any prior
  `prompt_results/` text.
- **Design readings**: `lat.md/livestock.md`, `lat.md/livestock-systems.md`; implementation
  map: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/state-model.md`, `lat.md/scoring.md`.
- **No runtime probe was authorised.** No test, lint, typecheck, `lat check`, full check or
  live provider was run. All claims are `source-verified`; no `runtime-probed` claim exists.

## Source symbol anchors

All prompt-named anchors resolved against the current source tree:

| File | Symbols | Present |
|---|---|---|
| `src/farmbench/catalog/animals.ts` | `loadAnimalCatalog`, `parseAnimalCatalog` | yes |
| `src/farmbench/catalog/schemas.ts` | `ANIMAL_IDS` | yes |
| `src/farmbench/engine/scenario.ts` | `LIVESTOCK`, `STRUCTURES`, `buildStartingState` | yes |
| `src/farmbench/engine/state/herd-state.ts` | `HerdState` | yes |
| `src/farmbench/engine/livestock-constants.ts` | `HERD_HOUSING_CAPS` | yes |
| `src/farmbench/engine/livestock-ration.ts` | `SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `sizeWater`, `heatIntakeFactor`, `thermalBandsForDay`, `mitigateThermalLoad` | yes |
| `src/farmbench/engine/livestock-reserves.ts` | `allocateSequentialShares` (deprecated alias), `hungerTierForShare`, `thirstTierForShare`, `dailyMortality`, `conditionDrift` | yes |
| `src/farmbench/engine/livestock-growth.ts` | `feedConversionAtWeight`, `weightAtAgeKg` | yes |
| `src/farmbench/engine/livestock-husbandry.ts` | `penConditionBand`, `penConditionGainFactor`, `stockWaterOutage`, `assessTreatmentPrecision` | yes |
| `src/farmbench/engine/grazing.ts` | `penManureKgPerDay`, `penManureZoneSpread`, `manureHandlingEconomics` | yes |
| `src/farmbench/engine/housing.ts` | `checkHousingCapacity`, `HOUSING_FULL`, `FENCE_DOWN` | yes |
| `src/farmbench/engine/care.ts` | `careStatus`, `penCleaningDueDays`, `herdIsNeglected` | yes |
| `src/farmbench/engine/livestock-disease.ts` | `HERD_PATHOGENS`, `advanceHerdDisease`, `vaccinateHerd`, `herdQuarantined` | yes |
| `src/farmbench/engine/livestock-health.ts` | `feedHazardHealthFactor`, `healthCoverageRiskFactor`, `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `cohortStatus` | yes |
| `src/farmbench/engine/livestock-cohorts.ts` | `advanceAnimalsSeir`, `saleGateForHerd` | yes |
| `src/farmbench/engine/herd-health-programme.ts` | `HEALTH_TASKS`, `healthProgrammeCoverage`, `dueHealthTasks` | yes |
| `src/farmbench/engine/livestock-welfare.ts` | `herdWelfare`, `welfareBand`, `welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD` | yes |
| `src/farmbench/engine/livestock-processing.ts` | `beefCarcassGradeForHerd`, `beefCarcassGrade`, `processorDeliveryAcceptance`, `processorCapacityGate`, `processorDailyCapacity`, `withProcessorSlotBooking`, `processorSlotLedgerKey`, `applyLateSaleDiscountCents`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` | yes |
| `src/farmbench/engine/market-sale-paths.ts` | `gradeMultiplier` | yes |
| `src/farmbench/engine/livestock-sale-gate.ts` | `livestockSaleGate`, `lotFoodSafetyBlock`, `livestockResidueTest`, `LIVESTOCK_SALE_GATE_CODES` | yes |
| `src/farmbench/engine/food-safety.ts` | `lotConsumptionBlock`, `UNSOUND_LOT_GRADES` | yes |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts` | `manageProcessorQueue`, `manageLivestockDepth` | yes |
| `src/farmbench/tools/livestock/registry-livestock.ts` | `liveHeadSaleGateBlock`, `MANAGE_LIVESTOCK_ACTIONS` | yes |
| `src/farmbench/engine/observe.ts` | `buildObservation`, `HerdObservation` | yes |
| `src/farmbench/engine/livestock-value.ts` | `removeHeadAndValue` | yes |
| `src/farmbench/engine/ledger.ts` | `postLedgerEntry` | yes |
| `src/farmbench/engine/scoring.ts` | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` | yes |

Also verified as present (not in the prompt anchor list but load-bearing):
`src/farmbench/catalog/data/animals/animals.json` (`feedlot`, `facility_beef_confinement_barn`,
`facility_beef_open_lot`), `src/farmbench/engine/calibrated-livestock.ts#normalizeLivestockSpeciesId`,
`src/farmbench/engine/run-config.ts#resolveRunConfig`, `#resolveLivestockDetail`,
`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
`src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`,
`src/farmbench/engine/predation.ts#advancePredationNight`,
`src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents`,
`src/farmbench/engine/livestock-tick.ts` `MANURE_HANDLING_CENTS_PER_HEAD_DAY` debit.

## Behavioural assertions derived from source (not runtime-probed)

1. **Catalog / opening state** — `animals.json` contains `feedlot` with `daily_feed_kg_per_head`
   10, `daily_water_l_per_head` 40, `daily_manure_kg_per_head` 20, products
   `graded-carcass` and `manure`; `scenario.ts#LIVESTOCK` contains only `H-001` layer.
2. **Housing caps** — `HERD_HOUSING_CAPS.feedlot = 60` and
   `HERD_CAPACITY_CAPS.feedlot = 60`; `buyLivestockFromSales` rejects above cap with
   `HOUSING_CAP_EXCEEDED` before ledger mutation.
3. **Ration** — `SPECIES_RATIONS.feedlot.required = ['cattle-grain','hay']`, substitute
   `['silage']`; `evaluateRation` yields 1.0 / 0.7 / 0.45 output multipliers;
   `rationSwitchPenalty` is active for 7 days at 0.6 health/day.
4. **Water** — `sizeWater` requires 1 space per 20 head (non-cattle/dairy) and 0.5 L/min
   per 10 head; `waterAvailabilityForHerd` composes freeze, quality, trough and flow;
   `stockWaterOutage` rejects `feed` with `WATER_EMPTY`.
5. **Pen / manure** — `penManureKgPerDay('feedlot', head, housing)` = head × 20 × capture
   share; `manureHandlingEconomics` blocks on winter ban / frozen ground / snow;
   `penConditionBand` reads `predation.beddingConditionPct ?? 90`; Night posts
   `MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1` per head once-keyed.
6. **Disease** — `HERD_PATHOGENS` includes `respiratory`; new infection sets
   `severity: 0.3`, `daysRemaining: 14`, `quarantined: true`; `advanceHerdDisease` caps
   `withinHerdIncidencePct` at 2 percentage points; `advanceAnimalsSeir` is pen-isolated
   with `penPressure` per cohort; `feedlot` is on the full individual table
   (`livestock-cohorts.ts:86`).
7. **Treatment** — `TREATMENT_PRODUCT_RULES` label withdrawal; `assessTreatmentPrecision`
   rejects wrong product/under-dose, extends withdrawal for overdose;
   `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)`.
8. **Sale gate** — `livestockSaleGate` order: `CLINICAL_SICK` before quarantine,
   withdrawal and certificate; `QUARANTINE_BLOCK` and `WITHDRAWAL_BLOCKED` refuse before
   head removal.
9. **Grade** — `beefCarcassGrade` ceilings: incomplete ration / health < 70 / active
   disease → `standard`; health < 85 → `select`; weight share ≥ 0.95 prime, ≥ 0.85 choice,
   ≥ 0.7 select.
10. **Processor** — `processorDeliveryAcceptance` appends `'processor capacity booked'`
    when `booked + requested > dailyCapacityHead`; `processorSlotLedgerKey` is
    `<processor>:<year>-<day>`; `withProcessorSlotBooking` returns the additive next map and
    does not itself refuse.
11. **Settlement** — `removeHeadAndValue` removes integer head and book value;
    `livestockSaleBookValueEntries` posts proceeds vs book; `computeNav` uses
    `livestockNavValueCents`; `forcedLiquidationNav` uses a 0.85 livestock haircut.
12. **Incident (fire/spill)** — `HERD_INCIDENT_SPECIES` includes `feedlot`;
    `seedHerdIncidentsFromEvents` seeds on a 0.4 draw; `consumeHerdIncidentTick` debits
    health/condition/feed, caps grade write-down at 0.5 and decays 25%.

## Replay / year-boundary assertions

- `advanceHerdForTick` does not reset `healthPct`, `conditionScore`, `avgWeightKg`, `disease`,
  `treatments`, `quarantineUntilDay`, `manureKg`, `feedLot`, `movements` at day 365.
- `migrateRetiredHerdStamps` carries an active quarantine/withdrawal onto a replacement
  herd id when a retired herd is replaced.
- `processorSlotLedger` and `processorDeliveryUsage` are year+day keyed, so a second delivery
  on the same day sums and is refused after capacity; the missed-pickup write-off is keyed
  by `PROCESSING-MISSED-PICKUP:${item.id}`.
- `pen-remediation`, `herd-incident-clean`, evasion fine and booking deposit keys prevent
  double posting on replay.

## Explicit non-re-probed statements

- No fixed-seed dispatcher call was executed. Every state/ledger/NAV effect in this report
  is inferred from the cited handler and engine code, not observed from a run.
- The "second batch", "730-day carry-over" and "replay" checks are source derivations; they
  were not executed.
- No provider, no live market, no test suite, no lint/typecheck, no `lat check` was run.

## Open gaps (see findings-and-fixes.md)

| Id | Gap | Class |
|---|---|---|
| F-01 | `rehome_livestock` bypasses the sale gate | source-verified |
| F-02 | Late-sale feed-waste haircut never armed for feedlot | source-verified |
| F-03 | Pen condition / ammonia / bedding decay opt-in only | source-verified |
| F-04 | No cross-pen shared bunk/water/equipment coupling | source-verified |
| F-05 | `process_livestock` defaults unweighed feedlot to 500 kg | source-verified |
| F-06 | Live-sale outlets do not apply feedlot `not_ready` | source-verified |
| F-07 | `withProcessorSlotBooking` is additive, not a coded refusal | source-verified |

## Post-implementation verification (2026-12-30)

The audit above is retained as original evidence. After implementing F-01..F-07 the
following exact commands were run:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle-consequences.test.ts` | 14 pass / 0 fail |
| `bun test tests/livestock-outage-gate.test.ts` | pass |
| `bun test tests/unit/w2-sale-gates.test.ts` | pass |
| `bun test tests/unit/engine/animal-care-sale-posting.test.ts` | pass |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts` | 33 pass / 1 pre-existing fail (`FL-01 beef_feedlot` alias) |
| `bun test tests/unit/engine/people-animals-labour-livestock.test.ts` | 1 pre-existing unrelated fail set (`donate`, `train_worker`, labour Night) |
| `bunx biome check` on the nine touched source/test files | 0 errors, 8 pre-existing warnings |
| `lat check` | 237 pre-existing repo-wide errors; no new error on `lat.md/livestock-systems.md` beyond the pre-existing `FEC_VALID_DAYS` broken link |
| `bun run scripts/check-import-cycles.ts` | exits 1 on the pre-existing 125-module cycle; the husbandry -> grazing edge was removed by relocating manure constants to `livestock-constants.ts` |

Open gaps resolved: F-01..F-07 are all implemented and verified. F-06 was resolved via
the documented live-sale policy branch (see `findings-and-fixes.md#implementation-status`).
