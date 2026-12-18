# Stage 7 - Catalog and tool wiring

- **Lens:** is there a flower-cull product and a compost feedstock record in the catalog, and are the disposal tools exposed and routed - or is the cull branch dead data with the nearest owner being the existing manure/compost path?
- **Fixed seed:** `--seed 1`
- **Probe command:** `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/inspect.ts` (prints the opening tool surface) and `.../probes/flower-probe2.ts` (scenario `market_channels_readout`)
- **Observed ledger delta (seed 1):** none - read-only tool discovery.
- **Verdict:** `dead/missing` for the cull branch; the sound-flower branch is wired.

## Intent in the docs

`lat.md/flowers.md#Catalog identity and units` fixes the flower catalog subset (`cut_flowers`, `sunflower_flowers`) and the `bunch` sale unit. `lat.md/flowers.md#Markets and settlement` names `florist_direct` (accepts A/B/C) and `flower_cull` (accepts only cull) as the flower channels. `lat.md/environmental-systems.md#Manure storage and valorization` is the compost owner. Nothing in the docs defines a flower-cull **product**; the catalog has a `compost` soil-amendment product but no flower feedstock record.

## What the code does / catalog contains

- Flower crops: `src/farmbench/catalog/data/crops/cut_flowers.json` and `sunflower_flowers.json` (category `flowers`, `bunch` base price, four / three cut windows).
- Flower channels: `src/farmbench/catalog/data/markets/markets.json` `channels[4]` `florist_direct` (18% premium, 2,400 bunches/day, accepted `florist_a|b|c`, 2 labour minutes/bunch) and `channels[5]` `flower_cull` (-60% premium, 900 bunches/day, accepted only `cull`).
- No flower-cull product exists. `flower_cull` is a channel id only. The nearest product is `compost` in `src/farmbench/catalog/data/products/soil_amendment.json` (`Finished compost`, 4,200c/acre, `estimate/low`), which is a purchasable amendment, not a cull outlet.
- No compost feedstock record for flowers exists; the only feedstock source in code is herd manure (`manure-storage.ts#buildCompostPile`).
- Tools exposed at the opening (from `availableToolsForState(state, 'morning')`, 511 tools): `apply_manure`, `manage_manure`, `hold_produce`, `get_waste_status`, `collect_waste`, `sell_direct`, `donate`, `get_flower_enterprise_budget`, `settle_florist_demand`, `dispose_expired_finished_good` (plus `manage_storage`).
- The channel readout publishes `flower_cull` with `gateSatisfied: true`, `remainingCapacity: 900` and `enablingTool: 'sell_direct'` - with no hint that its only accepted grade is refused as unsound.

## What works

- Both flower crops load, validate, and carry bunch-denominated yield and price.
- `florist_direct` is a real routed channel: capacity, unit, labour and accepted grades agree with the lot unit.
- Storage (`hold_flowers`), sale (`sell_direct`, `settle_florist_demand`), donation (`donate`) and disposal (`disposeFlowerLot` via donate/processing/forced sale) are all reachable tools.
- Compost tooling (`manage_manure action=pile|turn|apply`) is exposed and routed for manure.

## What is broken or missing

1. **`flower_cull` is dead data.** The channel advertises itself as available but every cull lot is refused `UNSOUND_LOT` by the shared consumption gate before settlement (Stage 3, probes on seeds 1 and 2).
2. **No flower-cull product or compost feedstock record.** There is no catalog object an agent could point at to convert cull bunches into compost mass or a waste duty.
3. **No flower-specific disposal tool.** The paid disposal exists only as a side effect of `donate`, `process_value_added_batch` or a forced sale; an agent cannot call "dispose cull flowers" directly, and the side-effect calls return `OK`.
4. **The channel readout is misleading** (`gateSatisfied: true` for an outlet that cannot settle its grade).

## Fixes

- Add a `flower_cull` feedstock row to the catalog (product or handling record) and wire it into `buildCompostPile` (Stage 4), or delete the `flower_cull` channel and document paid disposal as the only exit.
- Register a first-class `dispose_flower_lot` tool over `flower-enterprise.ts#disposeFlowerLot` so the paid exit is explicit and testable.
- Make `get_market_channels` mark a channel whose `accepted_grades` are all refused by `UNSOUND_LOT_GRADES` as `gateSatisfied: false` with the refusing authority.

## Symbols inspected

`src/farmbench/catalog/data/crops/cut_flowers.json` · `sunflower_flowers.json` · `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`) · `src/farmbench/catalog/data/products/soil_amendment.json` (`compost`) · `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` · `src/farmbench/engine/flower-contract.ts#isFlowerCropId` · `src/farmbench/tools/registry.ts#availableToolsForState` · `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` · `src/farmbench/tools/registry/diversification.ts#settle_florist_demand` · `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` · `src/farmbench/tools/registry/community.ts#donate`
