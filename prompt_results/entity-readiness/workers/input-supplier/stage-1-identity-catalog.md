# Stage 1 - Identity and catalog

Question: is `input_supplier` a real catalog id or reputation key with persisted state, rather than a hard-coded display name?

## Verdict

Fully functional. The counterparty key and the per-supplier key family exist, are seeded at opening, and are persisted in hashed state. Supplier identity comes from the product catalog's supplier policies.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Counterparty key | `src/farmbench/engine/reputation.ts#COUNTERPARTY.inputSupplier` = `'input_supplier'` (line 41) | source-verified | Pass |
| Per-supplier key | `reputation.ts#inputSupplierReputationKey` lines 381-385 (`input_supplier:<supplierId>`) | source-verified | Pass |
| Seeded at opening | `scenario.ts#buildStartingState` lines 806-810 via `createReputationState([...Object.values(COUNTERPARTY), ...])` | source-verified | Pass |
| Catalog supplier ids | `src/farmbench/catalog/data/products/manifest.json` `supplier_policies`: `coop_standard`, `chemical_dealer`, `feed_mill`, `fuel_terminal`, `hatchery`, `breeding_stock` | source-verified | Pass |
| Products bind a supplier | Product rows carry `supplier_id`; `order_input` resolves `product.supplier_id` (`inputs.ts:179-186`) | source-verified | Pass |
| Persisted state shape | `src/farmbench/engine/state/community-state.ts#ReputationState` / `#CounterpartyReputationState`, carried as `FarmState.reputation` | source-verified | Pass |
| Discovery tool | `src/farmbench/tools/registry/community.ts#communityToolEntries` `get_reputation` (order 83, phase `*`) | source-verified | Pass |
| Input market readout | `src/farmbench/tools/registry/markets.ts` `get_input_market` (order 74, phase `*`) quotes each product with `supplierId` and `supplierStandingPriceMultiplier` (`market-input-quote.ts:68-81,185-192`) | source-verified | Pass |
| Not a neighbour/landlord row | `neighbours.json` and `landlords.json` contain no input supplier | source-verified | Intended: counterparty identity space |

## Trace

`input_supplier` is a member of the closed `COUNTERPARTY` table (`reputation.ts:18-42`) and is pre-seeded with the neutral record by `createReputationState` during `buildStartingState` (`scenario.ts:806-810`). The per-supplier form `input_supplier:<id>` is created on first write by `recordInputSupplierStanding` (`reputation.ts:405-435`), using ids drawn from the supplier-policy catalog rows bound to products. `getInputSupplierReputationScore` (`reputation.ts:387-396`) resolves the per-id record and falls back to the shared legacy key, then to the neutral default via `getCounterpartyReputation` (`reputation.ts:144-155`).

Nothing is a hard-coded display name: the id is the key, the band is derived (`reputationBand`, `reputation.ts:99-106`), and the readout in `get_input_market` is computed from persisted state and the catalog policy.

## Findings

None at this stage.
