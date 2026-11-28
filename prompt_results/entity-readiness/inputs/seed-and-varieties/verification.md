# Verification — `seed-* / variety ids`

All rows re-derived from current `src/` during this re-run. No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| seed.json SKUs | catalog/data/products/seed.json | 17 products (counted this re-run) | source-verified |
| seedPopulationForCrop / band | catalog/seed-populations.ts:224,219 | w3-read-tools; crop-completion | source-verified |
| seedRateSeedsPerAcre | catalog/seed-populations.ts:203 | registry-work-order-planting.ts:796 | source-verified |
| varietiesForCrop / rankVarieties | engine/varieties.ts:189,198 | plant completion | source-verified |
| createCropStand | engine/phenology.ts:352 | crop-completion.ts:1012; crop-zones.ts:497 | source-verified |
| placeInputOrder / deliverDueInputOrders | engine/input-market.ts:532,976 | order_input | source-verified |
| requireSeedInventoryForPlantOrder | engine/input-market.ts:1297 | plant order gate | source-verified |
| TOOL_REGISTRY / availableToolsForState | tools/registry.ts:578,714 | dispatcher | source-verified |
| postLedgerEntry / assertStateInvariants | ledger.ts:141; state/invariants.ts:106 | settlement | source-verified |
| scoreFarmRun / computeNav | scoring.ts:968,757 | NAV | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and line citations in this folder.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none. No dispatch, `bun test`, check chain or model call.
- **historical:** prior audit content treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of seed-* / variety ids-attributable profitability for seed 1001 or any other seed.
- No claim that two seed rates produce distinct persisted stands today (they do not, F-02).
