# Verification - beef cow-calf

This file records what was checked, how, and what was deliberately not run. No runtime probe was
authorized for this audit, so there is no `runtime-probed` evidence anywhere in this folder.

## Evidence classes

| Class | Meaning in this audit |
|---|---|
| source-verified | Read in the current `src/farmbench/**` at the cited symbol |
| committed-artifact | `lat.md/`, catalog JSON, root `README.md`, `CHANGELOG.md` |
| runtime-probed | **None** - no seed, test or provider was executed |
| historical | The prior reports in this folder, used only as leads |

## Evidence base read

- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`,
  `lat.md/community-welfare.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/scoring.md`, `lat.md/simulation.md`,
  `lat.md/architecture.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`,
  `lat.md/glossary.md`, `lat.md/finance-night.md`, `lat.md/compliance-trade.md`,
  `lat.md/environmental-systems.md`, `lat.md/design-decisions.md`, `lat.md/events-markets.md`,
  `lat.md/finance.md`, `lat.md/testing.md`, `lat.md/catalog.md`, `lat.md/engine-support.md`,
  `lat.md/core-primitives.md`, `lat.md/machinery-labor.md` plus targeted sections of the remaining
  top-level docs (the full set of non-test markdown files under `lat.md/` was swept; the ones above
  are the ones whose text is cited) [committed-artifact].
- Root `README.md` and `CHANGELOG.md` [committed-artifact].
- `src/farmbench/catalog/data/animals/animals.json`, `src/farmbench/catalog/data/products/livestock.json`,
  `src/farmbench/catalog/data/genetics/genetics.json` [committed-artifact].
- Prior reports in `prompt_results/consequences/animals/01-beef-cow-calf/` [historical].

## Source-derived checks

| Check | Source | Result |
|---|---|---|
| Opening scenario seeds only `H-001` (layer) | `src/farmbench/engine/scenario.ts#LIVESTOCK` | Confirmed; beef must be bought |
| Beef purchase bounds 6-40, cap 40 | `registry-livestock-sales.ts#HERD_MIN_CAPACITY_CAPS`/`#HERD_CAPACITY_CAPS`, `livestock-constants.ts#HERD_HOUSING_CAPS` | Confirmed |
| Generated herd id comes from state | `registry-livestock-sales.ts#allocateHerdId` (`createId('herd', highWater)`, `herdIdHighWater`) | Confirmed; exact id not asserted |
| Live mortality authority | `livestock-tick-helpers.ts#settleMortality`, `livestock-value.ts#removeHeadAndValue`/`#applyMortalityWriteDown` | Confirmed |
| `survivorsAfterDays` is advisory | `calibrated-livestock.ts#survivorsAfterDays`; only caller `#cohortSurvivorProjection`, re-exported by `livestock.ts` with no live consumer | Confirmed; never credited with a death or sale |
| Feed/water shortfall prices mortality | `livestock-reserves.ts#dailyMortality` (feed 0.02, water 0.035), `#conditionDrift` | Confirmed |
| Water freeze state from persisted truth | `livestock-reserves.ts#waterFreezeFraction`, `livestock-tick.ts#thermalReserveForHerd` | Confirmed; `heated` persists (FB-08) |
| Pasture rotation gates | `grazing.ts#checkRotation`/`#rotationGate`, `PADDOCK_REST_DAYS_REQUIRED = 21`, `PARASITE_DECAY_PER_REST_DAY = 0.95` | Confirmed; daily intake ignores paddock (FB-19) |
| Overstocking priced twice | `housing-grazing.ts#overstockingConditionPenalty`/`#overstockingMortalityUplift`, `livestock-welfare.ts#herdWelfare` | Confirmed |
| Disease spread authority | `livestock-disease.ts#advanceHerdDisease`, `livestock-cohorts.ts#withinHerdIncidencePct`/`#advanceAnimalsSeir` | Confirmed; pen-isolated |
| Shared water input unused | `advanceHerdDisease` `sharedWater` option; no caller passes it | Confirmed (FB-21) |
| Paid mitigation floor | `advanceHerdDisease` `Math.max(1, introductionMultiplier)` | Confirmed (FB-16) |
| Dystocia at natural calving | `livestock-tick.ts` dystocia block, `livestock-husbandry.ts#dystociaAtCalving` | Confirmed |
| Colostrum window 2 days | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS`, `#colostrumStatus`, `#giveColostrum` | Confirmed |
| Colostrum counters reset only at birth | `resetColostrumForYear` called from `recordHerdBirth` only | Confirmed (FB-23) |
| Sale gate codes | `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`/`#livestockSaleGate` | Confirmed; clinical sick, standstill, quarantine, material vector, control zone, withdrawal, deadstock, certificate, maturity |
| Caller clear flags ignored | `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` | Confirmed |
| Restricted-product script | `livestock-husbandry.ts#assessTreatmentPrecision` vs `#vetScriptFor` | Confirmed gap (FB-03) |
| Disposal compounding always on | `livestock-husbandry.ts#advanceDisposalCompounding`, `finance/lifecycle-night.ts#disposalCompoundingNight`, `finance-system.ts` | Confirmed; `enableDisposalCompounding` unread |
| Disposal night key | `advanceDisposalCompounding` `${key}@${clockOrdinal}` | Confirmed; prior one-shot finding resolved |
| Disposal clock basis | `staleDisposalClock` `Math.max(...outstandingOrdinals)` vs `predation.ts#deadStockDisposalGate` `Math.min` | Confirmed (FB-09) |
| Disposal evidence source | `care.recentTasks`, `MAX_CARE_TASK_RECORDS = 20` | Confirmed (FB-29) |
| Pen-cleaning species guard | `care.ts#penCleaningDueDays` | No species guard; prior finding resolved |
| Cull class for beef | `livestock-cohorts.ts#cullClassForHerd` generic tail | Confirmed ignores disease/health/lameness (FB-14) |
| Auction ignores cull class | `registry-livestock-depth.ts` auction branch `auctionBookValueCentsPerHead` | Confirmed |
| Processing lot value | `animal-care.ts#process_livestock`, `animal-enterprises.ts#livestockProductLotAmounts` | Confirmed catalog-price lot (FB-07) |
| Product-sale welfare scope | `registry-livestock-sales.ts#sellLivestockProduct` | Confirmed species-wide and chicken-only processing quality (FB-13) |
| Weaning age source | `registry-livestock-followups.ts#weanFollowup`, `livestock-growth.ts#weanEligibility` | Confirmed dam age (FB-06); `process_livestock` has a weight fallback |
| Missed pickup receivable | `livestock.ts` pickup block, `market-system.ts#settleProcessingItems` | Confirmed no write-off (FB-04) |
| Lien on livestock-product sale | `registry-livestock-sales.ts#sellLivestockProduct` vs `lender.ts#lienSaleStatusForLot` callers | Confirmed absent (FB-05) |
| Herd collateral | `lender.ts#resolveCollateralValueCents` | No livestock branch (FB-05) |
| NAV herd adjustment | `zone-observability.ts#livestockNavValueCents`, `scoring.ts#environmentalQualityBreakdown` | Confirmed opening-relative only (FB-02) |
| Weight monotonicity | `livestock-tick.ts#finalizeHerdTick`, `livestock-cohorts.ts#advanceAnimalsGrowth` | Confirmed never falls (FB-12) |
| SEIR dead rows | `advanceAnimalsSeir`, `livestock-detail-tick.ts#advanceHerdDetail` | Confirmed unsettled (FB-18) |
| Manure handling wage | `livestock-tick.ts` swine-only Night block | Confirmed (FB-15) |
| Water test/treat | `registry-livestock.ts#waterLivestock` | Caller nitrate/salinity; treat writes no quality (FB-17) |
| Livestock detail selection | `run-config.ts#resolveRunConfig` | Hardcoded `individual` (FB-27) |

## Replay and determinism assertions (source-derived)

- All stochastic livestock draws are addressed through `uniform`/`headDraw` with explicit streams
  (`livestock`, `herd.individual`, `health.treatment`, `breeding.conception`, `husbandry.routine`,
  `disposal.avian`, `predation`); no mutable RNG state exists between calls
  (`src/farmbench/core/rng.ts#uniform`).
- Per-head draws sort inputs by animal id before drawing (`livestock-cohorts.ts#advanceAnimalsSeir`),
  so worker count/insertion order cannot change the outcome.
- Replay guards: ledger `onceKey` (evasion fine, residue fine, incident cleanup), processor slot
  ledger keys, `disposalCompoundedMovementIds` night keys, `herdIdHighWater`, movement high-water.
- Year boundary: `src/farmbench/engine/clock.ts#advancePhase` is the only rollover; it increments
  `yearIndex` and keeps `ticks` monotonic. No livestock code resets state on day 365. Colostrum
  counters are the only year-scoped seam and are cleared only by the next birth
  (`resetColostrumForYear`), which cannot heal an adult cow.

## Explicitly not re-probed

- No runtime probe was authorized: `runtime-probed` is empty for this audit.
- Not run: `bun test`, any test file, `tsc --noEmit`, Biome/lint, `lat check`, `bun run check`,
  `reference:check`, `bun run reference:year`, any provider or model call, any season/run execution.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only
  `prompt_results/consequences/animals/01-beef-cow-calf/` was written.
- Consequently gate 10 (repeatable and economical) is **NOT VERIFIED**, and every verdict about
  actual death/sale counts on a live seed remains a source-derived expectation, not an observation.
