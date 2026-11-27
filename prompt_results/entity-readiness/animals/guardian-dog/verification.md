# Verification — guardian dog

## Method

Direct source reads and targeted absence checks. No `bun test`, `lat check`, full check chain, live model provider, or fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

12 section-3 stages with evidence matrices and complete traces; see README index.

## Symbol presence

| Prompt symbol | Present | Location / note |
|---|---|---|
| `parseAnimalCatalog` / `ANIMAL_IDS` | yes | `catalog/animals.ts:17`, `catalog/schemas.ts` |
| `createLivestockSystem`, `HERD_HOUSING_CAPS`, `HERD_CAPACITY_CAPS` | yes | `engine/livestock.ts`, `livestock-constants.ts:50` (guardian cap **exists**), `registry-livestock-sales.ts:1315` |
| `SPECIES_RATIONS`, `SPECIES_GROWTH_CURVES`, `BREEDING_WINDOWS` | absent for guardian_dog (intentional) | fails safe |
| `CARE_TASK_SPECS` with `walk_guardian_dogs` | **no** | chore is in `SPECIES_CHORES` `species-husbandry.ts:136` |
| `predationRisk` / `installPredatorControl` | yes / yes | `predation.ts:364` / `:468` — guardian_dog not installable |
| `assignGuardian` / `assignedGuardianReduction` | yes | `predation.ts:300` / `:268` (live guardian seam) |
| `guardianWalkReduction` | yes | `species-husbandry.ts:387` |
| `livestockSaleGate` / `processorDeliveryAcceptance` / `transportWelfare` | yes | no guardian_dog product path |
| `recordTreatment`, `advanceHerdDisease`, `herdWelfare` | yes | stage 5 matrix |
| `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | yes | stage 12 matrix |

## Source-derived checks

- `assignGuardian` refuses `healthPct<70`, `head<=0`, stale/no walk — seam cannot be forged by caller labels.
- A 30-day walk freshness window and 0.55 reduction ceiling are persisted in `guardianWalkReduction`.
- No product id, mapped species or `CULL_PRODUCT_BY_SPECIES` entry exists for guardian_dog → no cash mint at source.

## Not established

- Runtime predation-loss comparison (0 vs 1–4 walked dogs) — not executed.
- Fixed-seed profitability and NAV durability.

## Scope compliance

Only `prompt_results/entity-readiness/animals/guardian-dog/` was written; no source/test/config/`lat.md/` changes.
