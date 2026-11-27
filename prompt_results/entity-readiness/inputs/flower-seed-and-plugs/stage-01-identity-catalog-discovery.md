# Stage 1 — Identity, catalog and discovery — `flower_seed_and_plugs`

The prompt premise that no flower SKUs or crop ids exist is **stale**: `seed-cut_flowers` and `seed-sunflower_flowers` are validated catalog SKUs and both crops are in `CROP_IDS`. No **plug** SKU exists, and no flower variety rows exist — those absences are recorded.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| 17 seed SKUs incl. 2 flower SKUs | source-verified | PASS | catalog/data/products/seed.json |
| Flower crop ids admitted | source-verified | PASS | schemas.ts:43-71 (`CROP_IDS`, `FLOWER_CROP_IDS`); catalog/data/crops/cut_flowers.json, sunflower_flowers.json |
| Validated price/unit/provenance | source-verified | PASS | products.ts:73-103,177-193 |
| Plug SKU / plug-tray unit | source-verified | FAIL (absent) | no plug row in seed.json; no plug token in catalog |
| Flower varieties | source-verified | FAIL (absent) | varieties.json 9 ids; engine VARIETIES 13 rows; none for flower crops |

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

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — seed SKUs and crops exist; plug SKU and flower varieties do not (F-01/F-02).
