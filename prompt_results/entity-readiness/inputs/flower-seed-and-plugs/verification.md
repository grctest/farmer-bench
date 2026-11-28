# Verification — `flower_seed_and_plugs`

All rows re-derived from current `src/` during this re-run. No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| seed.json flower SKUs | catalog/data/products/seed.json | 17 SKUs incl. 2 flower (counted) | source-verified |
| FLOWER_CROP_IDS / CROP_IDS | catalog/schemas.ts:68 | catalog/crops.ts:144,219 | source-verified |
| SEED_POPULATION_BANDS (flowers) | catalog/seed-populations.ts:168-177 | w3-read-tools; plant order | source-verified |
| seedPopulationForCrop | catalog/seed-populations.ts:224 | w3-read-tools.ts:380 | source-verified |
| createCropStand | engine/phenology.ts:352 | crop-completion.ts:1012 | source-verified |
| varietiesForCrop / rankVarieties | engine/varieties.ts:189,198 | plant completion | source-verified |
| placeInputOrder / deliverDueInputOrders | engine/input-market.ts:532,976 | order_input | source-verified |
| mintOrderedSeedLot / isSeedProductId | engine/input-market.ts | delivery | source-verified |
| requireSeedInventoryForPlantOrder | engine/input-market.ts:1297 | plant gate | source-verified |
| seedLotPlantingEligibility | engine/varieties.ts:333 | activation | source-verified |
| seedCostCentsPerAcre / grossRevenueCentsPerAcre | catalog/economics.ts | settlement | source-verified |
| TOOL_REGISTRY / availableToolsForState | tools/registry.ts:578,714 | dispatcher | source-verified |
| postLedgerEntry / assertStateInvariants | ledger.ts:141; state/invariants.ts:106 | settlement | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and line citations in this folder.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none. No dispatch, `bun test`, check chain or model call.
- **historical:** prior audit content treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of flower_seed_and_plugs-attributable profitability for seed 1001 or any other seed.
