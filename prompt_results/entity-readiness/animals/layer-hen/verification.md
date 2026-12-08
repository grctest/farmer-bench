# Verification - layer hen

## Method

Source-first audit of the current working tree. I did not read `plans/` or `deferred/`. The prompt's named symbols were resolved by repository-wide grep before reading, and every one of the following was found at the location the prompt cites:

`parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `advanceHerdForTick`, `advanceHerdDetail`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `advanceLayerProgramNight`, `layerProductionFactor`, `startForcedMolt`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `SPECIES_LIFECYCLE_BASELINES`, `survivorsAfterDays`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `recordTreatment`, `withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `predationRisk`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `eggPremiumMultiplierFor`, `layerFeedIndex`.

`callVetLivestock` was found at `src/farmbench/engine/livestock/call-vet.ts`, not in a registry file; the prompt's note that this module now exists is correct.

## Evidence classes used

- **source-verified**: read directly in `.ts`/`.json` source in this session.
- **committed-artifact**: not used (no artifacts were consulted for status).
- **runtime-probed**: none. No `bun test`, no check chain, no model provider, no dispatcher probe (no operator authorisation).
- **historical**: the prompt's "current implementation notes" were treated as leads only; two of its caveats were re-checked and one (natural poultry HPAI) is now stale.

## What was verified

- Catalog row for `layer`, cap 1,500 in both the buy-side and tick-side tables, 350c/head, 0.11 kg feed, 0.25 L water, 0.85 product units, 0.025 kg manure.
- Purchase path enforces species cap and structure capacity before cash/ledger mutation.
- `placeChicks` enforces `HERD_HOUSING_CAPS`/`checkHousingCapacity`.
- Ration card (layer-ration required, cattle-grain substitute at 0.7), switch penalty, seasonal feed index with live callers.
- Heat intake is consumed in the tick; heat does not enter the layer egg multiplier (finding).
- 21-day incubation arithmetic in `advanceHatcheryNight`, Night caller in `labor-system.ts`.
- Layer age ramp/decline, molt suppression 0.15 and 45-day recovery, registration seed stamps (finding).
- Egg grade persisted at collect; sale reads lot grade and persisted housing; caller price ignored.
- Spent-hen thresholds and months-late cap; cull price consumes monthsLate.
- Manure accrual 0.025 kg/head/day, handling wage at Night, storage/application tools.
- Natural HPAI draw and `poultryHpaiDrawEnabled: true`; 6.2-mile control zone, depopulation and indemnity constants; deadstock rejection.
- Invariant entry point and its delegation to livestock/manure modules; no poultry-specific rule found (finding).

## What was NOT verified

- Any runtime outcome: no seed was simulated, so no claim is made that a 365-day layer season reaches terminal state or is profitable.
- File-system I/O errors were intermittently raised on some paths (`src/farmbench/catalog/data/*` directories, `src/farmbench/engine/spatial/parallel/*.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`). Retries succeeded for the JSON files read; the unreadable modules were not needed for layer conclusions.
- Economic viability: reference prices are provisional/low-confidence; only a fixed-seed probe could establish it.

## Suggested authorisation probe

`farmbench run --seed 1 --scenario <layers-only>` for 365 days, collecting and selling eggs daily, with a paired run that calls `manage_poultry action=register` on day 1, comparing egg units and final NAV. This directly tests LH-F01 without touching source.

## Enhancement pass

Re-verified in current source this pass:

- LH-F01: `src/farmbench/engine/poultry.ts:147-164`, `:486-504`, `:507-535`; purchase age 126 at `src/farmbench/tools/livestock/registry-livestock-sales.ts:1811-1824`.
- LH-F02 (invalidated): `src/farmbench/engine/livestock-tick.ts:836-839` (baseline heat intake) and `:876-883` (`effectiveYieldMultiplier` includes `thermalFactor`), consumed at `:1584`; the layer branch is `src/farmbench/engine/livestock-tick-helpers.ts:542-551`.
- LH-F03: `src/farmbench/engine/poultry.ts:375-385`; `src/farmbench/engine/livestock-cohorts.ts:1516-1527`.
- LH-F04a: `src/farmbench/engine/poultry.ts:429-463`, `:524-531`, `:636-684`.
- LH-F08b (corrected): natural draw `src/farmbench/engine/livestock-disease.ts:323-337`; sale block `src/farmbench/engine/livestock-sale-gate.ts:465-474`; `standstillStatus`/`depopulationPlan` `src/farmbench/engine/livestock-reportable.ts:285-309`, `:329-351`; control-zone writer `orderStandstill` `:200-269`.
- LH-F10 (corrected): `validatePoultryCycle` `src/farmbench/engine/state/invariants-livestock.ts:249-294`; `withUpdatedBatchCounts` `src/farmbench/engine/livestock-value.ts:90-134`; discarded return `src/farmbench/engine/livestock.ts:334-338`; stale readers `src/farmbench/tools/livestock/registry-livestock.ts:1135-1147` and `registry-livestock-sales.ts:229-249`.
- LH-F05: `src/farmbench/engine/livestock-growth.ts:123-134`.
- LH-F06: `src/farmbench/engine/calibrated-livestock.ts:163-172`, `:185`; re-export `src/farmbench/engine/livestock.ts:4-9`.
- LH-F07: `src/farmbench/engine/livestock-reportable.ts:134-137` vs `src/farmbench/engine/livestock-disease.ts:30-32`, `:305-337`.
- LH-F09: `src/farmbench/tools/livestock/registry-livestock.ts:1605-1624`.
- NEW-01: `src/farmbench/engine/poultry.ts:429-463`, `:524-531`, `:667-683`, `:860-867`; `src/farmbench/tools/registry/poultry.ts:217-227`.
- NEW-02: `src/farmbench/engine/poultry.ts:395-426`; `src/farmbench/tools/registry/poultry.ts:196-216`.

Grep/read queries used (repository-wide): `registerPoultryCycle|layerAgeFactor|PULLET_REARING_DAYS`, `productUnitsPerHead`, `survivorsAfterDays`, `cohortSurvivorProjection`, `SPECIES_GROWTH_CURVES`, `layerProductionFactor|layerLayMultiplier`, `honeyTradeBlocked` (not needed for layer conclusions), plus direct reads of `poultry.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-growth.ts`, `calibrated-livestock.ts`, `livestock-cohorts.ts`, `livestock-value.ts`, `livestock.ts`, `livestock-reportable.ts`, `livestock-disease.ts`, `livestock-sale-gate.ts`, `invariants-livestock.ts`, `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry/poultry.ts`, `animals.json`, `products/livestock.json`.

Could not re-verify: any runtime behaviour, seed outcome or profitability - no dispatcher probe is authorised; runtime not re-probed.

Evidence-class summary for the enhancement pass: source-verified for all finding dispositions; no committed-artifact or runtime-probed evidence was added.
