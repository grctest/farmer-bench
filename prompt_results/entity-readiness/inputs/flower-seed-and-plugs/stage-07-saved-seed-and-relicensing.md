# Stage 7 — Saved seed and relicensing — `flower_seed_and_plugs`

Saved-seed share and relicensing are live, and saved lots default to `traitLicensed:false` with a licence gate at planting.

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `SAVED_SEED_PRICE_SHARE` / `relicenseSeedLot` | source-verified | PASS | input-market.ts:285,465 |
| `LICENSE_REQUIRED` enabling relicense_seed | source-verified | PASS | registry-work-order-planting.ts:874-886 |
| Flower-specific saved-seed ban | source-verified | FAIL (absent) | no flower-specific identity/expense restriction |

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

Exposed PASS. Reachable PASS. Executed PARTIAL. Effective PARTIAL. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — generic licence gate is live; no flower-specific saved-seed rule (F-04).
