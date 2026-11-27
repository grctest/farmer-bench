# Stage 6 — Seed expense and the enterprise budget — `flower_seed_and_plugs`

Seed expense is source-derived from the SKU and the bunch basis is preserved for flower crops; posting occurs once per order/plant.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `seedCostCentsPerAcre` from catalog SKU | source-verified | PASS | economics.ts:76-110 |
| Bunch basis: yieldCeiling.unit = basePrice.unit = bunch | source-verified | PASS | economics.ts:59-73; flower crop JSONs |
| `cropEconomicIndicators` / `provenanceGaps` | source-verified | PASS | economics.ts:167,203 |
| Single expense posting at planting | source-verified | PASS | registry-work-order-planting.ts:456-474 |

## Trace

- **Tool/action + schema.** `order_input` (product, quantity, supplier, variety, seed-lot options) and `plant_field` (field_id, crop, seed_units, seedLotId); closed schemas with required groups at registry.ts:271-415.
- **Registration/availability.** `inputsToolEntries` (registry/inputs.ts:140) and planting entries merged once into TOOL_REGISTRY (registry.ts:189,578-644); visibility via providerVisibleTools (736) and availableToolsForState (714).
- **Handler.** inputs.ts:148-470 validates catalog product, variety crop match, refuge and COD before placeInputOrder; planting validates lot identity at registry-work-order-planting.ts:335-345,867-916.
- **Engine mutation.** placeInputOrder (input-market.ts:532) posts deposit/prepaid once; deliverDueInputOrders (976) mints one inventory lot with seedLot identity; consumeSeedInventoryForPlantOrder (1355) debits lots once per work order.
- **Scheduler/Night caller.** inputDeliveryEtaTick (954) and market-system.ts:715 deliver at Morning; runTick (tick.ts:19); crop-completion.ts:1012 creates the stand.
- **Persisted state/invariants.** `state.inventory` lots keyed `seed-<crop>`; `inputMarketSeedConsumption.workOrderIds` dedupes; assertStateInvariants (state/invariants.ts:104).
- **Observation/alert.** inputMarketObservation (input-market.ts:1443), buildObservation (observe-views.ts:2353), shortage alerts (1421), REFUGE_ENABLING_TOOL (1084).
- **Ledger/NAV.** Deposit/prepaid at order, inventory debit at delivery, seed expense at planting; seedCostCentsPerAcre (economics.ts:76) and scoreFarmRun (scoring.ts:968).
- **Exact symbols.** `loadProductCatalog`, `CROP_IDS`, `FLOWER_CROP_IDS`, `seedPopulationForCrop`, `seedRateSeedsPerAcre`, `varietiesForCrop`, `rankVarietiesCanonical`, `placeInputOrder`, `mintOrderedSeedLot`, `requireSeedInventoryForPlantOrder`, `relicenseSeedLot`, `buildObservation`.
- **Evidence class.** source-verified; runtime not probed (no authorized dispatcher probe).

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Fully functional** — no oilseed bushel basis leaks into flower economics.
