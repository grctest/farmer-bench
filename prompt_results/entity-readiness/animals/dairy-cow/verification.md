# Verification — dairy cow

## Method

Direct source reads only. No `bun test`, `lat check`, full check chain, live model provider, or fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

All 12 section-3 stages have an evidence matrix and complete trace; see README index.

## Symbol presence

| Prompt symbol | Present | Location |
|---|---|---|
| `parseAnimalCatalog`, `ANIMAL_IDS` | yes | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `createLivestockSystem`, `HERD_HOUSING_CAPS`, `HERD_CAPACITY_CAPS` | yes | `engine/livestock.ts`, `livestock-constants.ts:50`, `registry-livestock-sales.ts:1315` |
| `SPECIES_RATIONS`, `evaluateRation`, `heatIntakeFactor`, `COLOSTRUM_WINDOW_DAYS` | yes | `livestock-ration.ts:57/:194/:800`, `livestock-nutrition.ts:28` |
| `SPECIES_GROWTH_CURVES`, `selectionIndex`, `BREEDING_WINDOWS` | yes | `livestock-growth.ts:48`, `livestock-genetics.ts:237`, `livestock-breeding.ts:36` |
| `woodLactationYieldLbPerDay`, `milkSccDiscountFactor`, `dairyDryOffDue`, `milkAndBlock` | yes | `calibrated-livestock.ts:156/:241`, `dairy-operations.ts:568/:461` |
| `advanceHerdForTick`, `advanceHerdDetail`, `advanceHerdDisease`, `recordTreatment`, `withdrawalTicksRemaining` | yes | stage 5 matrix |
| `cullClassForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `herdWelfare`, `transportWelfare` | yes | stage 9 matrix |
| `CARE_TASK_SPECS`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | yes | stages 7/12 |
| `sire-dairy-001` | yes (as `milk_lb/fat_lb/protein_lb`) | `catalog/data/genetics/genetics.json:5` |

## Source-derived arithmetic

- `dairyDryOffDue(245)` is true; `shouldDryOff(245)` with default dry period 0 is false → DC-01.
- Wood curve peak `b/c ≈ 57 d`, within the advertised 50–60 day band.
- 283-day gestation + 305-day lactation + 60-day dry period persist as fields across yearIndex.

## Not established

- Dispatcher reachability/idempotency, fixed-seed profitability, runtime NAV durability.

## Scope compliance

Only `prompt_results/entity-readiness/animals/dairy-cow/` was written; no source/test/config/`lat.md/` changes.
