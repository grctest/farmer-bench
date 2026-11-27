# Stage 3 — Application mechanics — `seed-* / variety ids`

Population and variety helpers are live, but the population does not reach the persisted `createCropStand`; only canola uses it for a crusting target.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| seedRateSeedsPerAcre / seedPopulationForCrop | source-verified | PASS | seed-populations.ts:203-260 |
| Live caller only for canola target | source-verified | FINDING | crop-completion.ts:943 |
| createCropStand has no population argument | source-verified | FINDING | phenology.ts:352-390 |
| rankVarietiesCanonical merges engine + catalog | source-verified | PASS | varieties.ts:278-326; registry-work-order-planting.ts:59,1297 |

## Trace

- **Tool/action + schema.** `order_input` (product/item, quantity/qty, supplier, variety, seed-lot options) and `plant_field` (field_id, crop/crop_id, seed_units); schemas closed with required alternatives in registry.ts:271-415.
- **Registration/availability.** `inputsToolEntries` (registry/inputs.ts:140) and planting entries merged once into TOOL_REGISTRY (registry.ts:189,578-644); visibility via providerVisibleTools (736) and availableToolsForState (714).
- **Handler.** inputs.ts:148-470 validates product against catalog, variety crop match, refuge, COD then calls placeInputOrder; planting validates lot identity at registry-work-order-planting.ts:335-345,867-916.
- **Engine mutation.** placeInputOrder (input-market.ts:532) debits deposit/prepaid once; deliverDueInputOrders (976) mints inventory lot with `seedLot` identity; consumeSeedInventoryForPlantOrder (1355) debits lots once per work order.
- **Scheduler/Night caller.** inputDeliveryEtaTick (954) schedules morning delivery; market-system.ts:715 calls deliverDueInputOrders; runTick (tick.ts:19) drives phases.
- **Persisted state/invariants.** `state.inventory` lots with productId `seed-<crop>` and optional `seedLot`; `inputMarketSeedConsumption.workOrderIds` dedupes consumption; assertStateInvariants (state/invariants.ts:104).
- **Observation/alert.** inputMarketObservation (input-market.ts:1443), buildObservation (observe-views.ts:2353), input seed shortage alerts (1421).
- **Ledger/NAV.** Deposit/prepaid at order; inventory debit at delivery (postLedgerEntry); expense at planting; scoreFarmRun (scoring.ts:968).
- **Exact symbols.** `ProductCatalogSchema`, `loadProductCatalog`, `CROP_IDS`, `seedPopulationForCrop`, `seedRateSeedsPerAcre`, `varietiesForCrop`, `rankVarietiesCanonical`, `placeInputOrder`, `mintOrderedSeedLot`, `requireSeedInventoryForPlantOrder`.
- **Evidence class.** source-verified; runtime not probed (no authorized dispatcher probe).

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled PASS. Repeatable PASS (structural).

## Verdict

**Partially functional** — variety choice reaches ranking; population is a catalog claim, not stand state (F-02).
