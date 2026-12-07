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
