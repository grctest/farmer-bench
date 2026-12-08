# Verification - broiler

## Method

Source-first audit of the current tree (`plans/` and `deferred/` not read). The prompt's named symbols were resolved before reading: `parseAnimalCatalog`, `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `advanceHerdForTick`, `advanceHerdDetail`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `recordTreatment`, `withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `predationRisk`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. All were found in the current tree. `src/farmbench/engine/livestock.ts#createLivestockSystem` does **not** exist under that name - the prompt's premise is stale; the herd is created by `buyLivestock`. `callVetLivestock` lives at `src/farmbench/engine/livestock/call-vet.ts`.

**Enhancement-pass correction:** the sentence above about `createLivestockSystem` is wrong. It exists at `src/farmbench/engine/livestock.ts:368` and is wired as the tick system from `src/farmbench/engine/systems.ts:194`; herd creation is still in `buyLivestock`.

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

## Enhancement pass

Re-verified against current source (all source-verified; runtime not re-probed):

- BR-F02: natural HPAI draw returns a quarantined disease state only (`livestock-disease.ts:303-337`); `depopulationPlan` (`livestock-reportable.ts:329`) is invoked only from `depopulateFollowup` (`registry-livestock-followups.ts:522-579`). Confirmed.
- BR-F04: `finish` batches are returned unchanged (`poultry.ts:646`); no finish branch in `poultryAlerts` (`:722-819`) or `poultryNextActions` (`:878-953`). Confirmed.
- BR-F05: `withUpdatedBatchCounts` reapportions batch counts inside `removeHeadAndValue` (`livestock-value.ts:91-134`), so the stale window is mortality in the tick; the existing poultry invariant validates batch shape (`invariants-livestock.ts:261-295`) but has no `sum(birdCount) <= head` check. Confirmed with corrected scope.
- BR-F01: `BROILER_PHASES` at `livestock-ration.ts:113-117` (21/42/∞). Confirmed.
- BR-F03: needs-runtime; source shows the shared sale gate but outlet parity cannot be settled by reading.
- BR-F06: `POULTRY_HPAI_ANNUAL_RISK = 0.001` (`livestock-disease.ts:30`) consumed at `:310`. Confirmed.
- BR-F07: no pruning of `finish`/empty batches (`poultry.ts:646`; invariants validate only). Confirmed.
- NEW-01: `poultry.ts:687-717` stamps the herd age to the oldest placed broiler batch; `placeChicks` resets it to 0 (`:375-384`); ration phase (`livestock-husbandry.ts:329-343`) and growth (`livestock-tick.ts:549-553`) read the herd scalar; multiple concurrent batches are advertised (`poultry.ts:750-765`, `MAX_POULTRY_BATCHES`).

Queries used: greps for `BROILER_PHASES|POULTRY_HPAI_ANNUAL_RISK|advanceLayerProgramNight|poultryNextActions|layerProductionFactor|placeChicks|setIncubatorEggs|advanceHatcheryNight`, `depopulationPlan`, `birdCount`, `createLivestockSystem`; reads of `livestock-disease.ts:280-389`, `registry-livestock-followups.ts:490-579`, `poultry.ts:330-549,620-954`, `livestock-husbandry.ts:320-369`, `livestock-ration.ts:100-144`, `livestock-value.ts:90-144`, `livestock-tick-helpers.ts:290-429`, `invariants-livestock.ts:255-299`, plus all stage documents.

Evidence-class summary: all enhancement-pass claims are source-verified; none runtime-probed, committed-artifact or historical. Not re-verified: fixed-seed profitability, outlet withdrawal parity (BR-F03), and any runtime behaviour of the hatchery/batch path.
