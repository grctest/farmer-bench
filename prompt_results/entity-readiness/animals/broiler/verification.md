# Verification - broiler

## Method

Source-first audit of the current tree (`plans/` and `deferred/` not read). The prompt's named symbols were resolved before reading: `parseAnimalCatalog`, `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `advanceHerdForTick`, `advanceHerdDetail`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `recordTreatment`, `withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `predationRisk`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. All were found in the current tree. `src/farmbench/engine/livestock.ts#createLivestockSystem` does **not** exist under that name - the prompt's premise is stale; the herd is created by `buyLivestock`. `callVetLivestock` lives at `src/farmbench/engine/livestock/call-vet.ts`.

## Evidence classes

- source-verified: read in this session.
- runtime-probed: **none** - no tests, check chain, model provider or dispatcher probe were run.
- committed-artifact / historical: not used for current status.

## Verified

- Catalog row, 300 minimum, 2,500 cap, 400c/head, 0.11 kg feed, 0.22 L water, 0 product units, 0.03 kg manure.
- `weightAtAgeKg('broiler', 63)` reaches `marketWeightKg` 3.5 by construction; calibrated baseline mortality 0.0007.
- `BROILER_PHASES` 21/42 are the shipped boundaries consumed by `evaluateRation` and husbandry; older planning prose is stale.
- 21-day incubation, placement, 63-day rearing->finish transition, broiler age reset on placement.
- Gain is intake-driven (heat affects carcass weight), while no product units accrue before sale.
- Shared HPAI draw, control-zone, depopulation and indemnity constants; deadstock rejection; no poultry invariant.

## Not verified

- Any runtime outcome or profitability (no fixed-seed 365-day run).
- Live-auction vs processing outlet parity during withdrawal.
- The intermittent filesystem raised I/O errors on many paths during this session; retries succeeded for the files cited, and unreadable modules were not needed for the broiler conclusions.

## Suggested probe (needs authorisation)

`farmbench run --seed 1` with a broiler-only opening for two consecutive 84-day batches, then a heatwave seed; compare FCR, sale proceeds and NAV.
