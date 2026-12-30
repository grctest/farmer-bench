# Stage 1 — Orientation

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard` (`CANONICAL_OPENING_ID`), 40-acre `F-001` split into two 20-acre zones, active domains `farm`, `livestock`, `machinery`, `storage`, horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Question: can the agent discover a bloom-capable crop id, a stem/bunch unit, a cooler asset, a florist channel, and the next enabling tool before buying seed?

## Verdict

**Partially functional.** The crop id (`cut_flowers`), bunch unit (`bunch`), the `florist_direct`/`flower_cull` channels, the `flower_cooler` build and the cooler-hold action are all discoverable through public reads. The crop guide does not publish the flower stage ladder, the cut windows, or the expected cuts per year, and `get_profit_levers` has no flower lever (FF-10). At the opening scenario's field scale the discovered cooler cannot hold a realistic cut (FF-06).

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — observation reads | `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation` | phase `*`, read-only | `observeToolEntries`, `observabilityToolEntries`, `profitLeversToolEntries` | pure projections | — | none | — | — | `tools/registry/observe.ts#observeToolEntries`, `tools/registry/observability.ts#observabilityToolEntries`, `tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified | Pass |
| Bloom-capable crop id | discoverable before seed | `get_crop_guide crop=cut_flowers` returns `catalogCrop` + `catalogDetail` | available for any catalogue crop | reads `context.catalog.crops` | — | — | `catalogDetail.harvestMonths = [6,7,8,9]`, `basePriceUnit: "bunch"`, `yieldCeiling: 12,000 bunch/ac` | — | `tools/registry/observability.ts#get_crop_guide` (`catalogDetail` ~lines 1925–1955) | source-verified | Pass |
| Bunch sale unit | stem/bunch unit disclosed | `get_crop_guide` → `catalogDetail.basePriceUnit = 'bunch'`; `get_market_channels` → `capacity_unit = 'bunch'` | `get_market_channels` phase `*` | reads catalogue markets | — | — | `saleUnit` per row; `get_inventory` exposes `unit` | — | `engine/flower-contract.ts#FLOWER_SALE_UNIT`, `tools/registry/quotes.ts#getMarketChannels` | source-verified | Pass |
| Florist channel | discoverable before seed | `get_market_channels crop=cut_flowers` | phase `*`, read-only | filters `channel.crop_ids` | — | — | returns `florist_direct` (18% premium, 2,400/day, `florist_a/b/c`, `sell_direct`) and `flower_cull` (`cull`, `sell_direct`) | — | `tools/registry/quotes.ts#getMarketChannels`, `catalog/data/markets/markets.json` | source-verified | Pass |
| Cooler asset | discoverable before seed | `build_structure` enum includes `flower_cooler`; `description` names it | `build_structure` phase `M/A/E` | `buildFlowerCoolerStructure` | — | structure + infrastructure asset | `flower_cooler` in `build_structure` schema; `get_storage_status` | capital 400,000 c (`FLOWER_COOLER_CAPITAL_CENTS`) | `tools/registry/structures.ts#build_structure`, `engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` | source-verified | Pass |
| Next enabling tool | disclosed after a cut | `manage_storage action=hold_flowers` named by `flowerEnterpriseObservation.enablingTools` and by `flowerCoolingGate` / `flowerLotCoolingGate` | `manage_storage` phase `*` | — | — | — | `flowerEnterprise.enablingTools = ['manage_storage action=hold_flowers','sell_direct']`; alerts (FF-09 names `sell_product`) | — | `engine/flower-enterprise.ts#flowerEnterpriseObservation` | source-verified | Partial (FF-09) |
| Bloom/cut plan | stage ladder, cut windows, expected cuts before seed | `get_crop_guide` | — | — | — | `gdd.basis = 'per_cut'` → forage bulletin; no windows | — | `tools/registry/observability.ts#get_crop_guide` lines 2150–2151 | source-verified | **Fail — FF-10** |
| Profit lever | flower lever in `get_profit_levers` | `get_profit_levers` | phase `*` | reads `PROFIT_OPPORTUNITIES` | — | — | no flower/cooler lever | — | `engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` | source-verified | **Fail — FF-10** |

## Trace notes

- `get_observation` publishes `flowerEnterprise` only once a crop has revenue, cost, cut count, or bunches on hand (`observe.ts` ~line 6019), so at day 0 the agent relies on the crop guide, channel list and structure enum.
- `get_profit_levers` is the only discovery list and is closed (`PROFIT_OPPORTUNITIES`); nothing in it names the flower enterprise.
- `get_crop_guide`'s `bulletin.stages` branch is driven by `catalogCrop?.gdd.basis === 'per_cut'`, which is true for `cut_flowers` and `sunflower_flowers` as well as alfalfa, so flower crops inherit the forage ladder.

