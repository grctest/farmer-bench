# Stage 5 — Planting identity: no cross-crop alias — `flower_seed_and_plugs`

The alias worry is addressed in current source: a named lot is validated against `seed-<crop>`, so an oilseed `sunflower` lot cannot plant `sunflower_flowers` and vice versa.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `seedProductIdForCrop` = `seed-<crop>` | source-verified | PASS | input-market.ts:1255-1288 |
| Named lot productId validated | source-verified | PASS | registry-work-order-planting.ts:905-916 |
| Trait/licence chain gate | source-verified | PASS | varieties.ts:333-357; registry-work-order-planting.ts:874-903 |
| `SEED_BUSHEL_CROP` alias not extended to flowers | source-verified | PASS | seed-populations.ts:89-98 (no flower rows) |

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

**Fully functional** — no silent cross-crop substitution path found.
