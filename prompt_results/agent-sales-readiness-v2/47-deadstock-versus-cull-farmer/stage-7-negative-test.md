# Stage 7 — Negative test

The critical negative test — attempting to sell deadstock must post no cash — now passes explicitly in source. v1's latent unguarded dead-id seam is closed at two independent checks before the ledger is touched.

## What works

- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1287-1362`) returns `DEADSTOCK_NOT_SALEABLE` with the dead ids in `blockedIds` when a scoped `animalIds` list includes an animal for which `isDeadAnimal` is true (`:1312-1330`).
- `sellLivestock` passes scoped ids into that gate (`src/farmbench/tools/livestock/registry-livestock.ts:1389-1394`) and maps the code to the registered `DEADSTOCK_REJECTION_CODE` (`:1395-1405`; constant at `:91-94`; code registered in `tool-codes.ts:191,513`).
- A second explicit check re-filters `herd.individuals` for dead ids and rejects with `reason:'deadstock must be disposed of, not sold'` (`:1421-1438`) **before** the `postLedgerEntry` cash debit at `:1480-1513`. No cash, receivable or reputation write occurs on either path.
- `parseAnimalScope` (`livestock-cohorts.ts:732-806`) rejects dead ids at `:793-801` with `DEADSTOCK_NOT_SALEABLE` detail, so `process_livestock` (`animal-care.ts:875-885`) is also blocked. [[lat.md/livestock#Herds]]

## What is broken or missing for an AI agent

- **The negative test is not expressible from the advertised schema.** `animalIds` is in broad validation (`input-schema-fallbacks.json#all`) but absent from `tools.manage_livestock`; a provider-driven agent trying to scope a dead id gets a schema rejection before the domain rule is reached. The domain code exists, but discovery of the rule is poor.
- **Unscoped whole-herd sales are still blocked only by head count** (`:1324-1330`); a herd that still reports dead individuals in its `head` total could in principle be sold without individual scoping. No live caller or probe demonstrates that exploit in current source.
- The rejection does not carry `enablingTool:'husbandry_task task:dispose'`, so an agent that hits it is not told the correct path.

## How to fix

- Add `animalIds` to the `manage_livestock` generated schema (Stage 6) and include `enablingTool:'manage_livestock action:husbandry_task task:dispose'` in `DEADSTOCK_REJECTION_CODE` result data.
- Add a seeded negative test asserting unchanged cash and the new code for a scoped dead id, and assert `assertLedgerBalanced` ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## Evidence

Source-verified: `livestock-cohorts.ts:732-806,1287-1362`; `registry-livestock.ts:91-94,1389-1405,1421-1438,1480-1513`; `tool-codes.ts:191,513`; `animal-care.ts:875-885`; `input-schema-fallbacks.json#all` vs `#tools.manage_livestock`. Runtime probe unavailable (F-09).
