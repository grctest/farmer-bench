# Stages 5-8: operation/capacity, wear, repair, winter/frost

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 Operation | `store_root_crop`, `manage_storage move` | storage domain | `storage.ts` (2204, 1393) | assigns lot; cwt capacity | Night decay | `storageStructureId`, quantity in own unit | `UNSAFE_STORAGE` overflow | none | `storage-logistics.ts#rootOccupancyCwt` (253) | source-verified |
| 5 Loss | Night decay | every ruleset | agronomy Night (2139) | quantity/value via `keep` ratio | `agronomy.ts` | `storageLossPct` monotone | n/a | not traced | `crop-quality.ts` (1505-1567) | source-verified |
| 6 Wear | inspection | infrastructure | `inspectInfrastructureAsset` (876) | condition/failed | event/Night (not traced) | asset `failed` | notice | repair cost | `infrastructure-assets.ts#failedStorageSpoilageFactor` (1172) | source-verified (skips root) |
| 7 Repair | `repair_structure` | machinery-repair domain | `machinery-repair.ts` (410) | restores condition | work order | clears storm at full | notice | debit once | `infrastructure-assets.ts#applyStructureConstruction` (1439) | source-verified (partial) |
| 8 Frost | root frost exposure | Night when frost | `applyRootFrostExposure` | lot loss | `agronomy.ts:2145-2153` | `storageQuality` | frost notice | n/a | `agronomy.ts` (2146) | source-verified (caller) |
| 8 Flood | `protect_assets_from_flood` | infrastructure | `protectAssetsFromFlood` (1569) | stamps protection | flood night | `floodProtectedThroughDay` | notice | 25000c | `infrastructure-assets.ts` | source-verified (helper) |

## Trace notes

**Stage 5 - operation and capacity (functional).** Root lots conserve their own weight unit;
`binSpoilageLossByUnit` converts to cwt for the shared decay math and back so `cwt`, `t`
and `short_ton` lots shrink correctly (`storage-logistics.ts:1279-1300`). The Night decay
applies a monotone `storageLossPct` and a `keep` ratio to quantity/value
(`crop-quality.ts:1505-1567`). The market Night pass deliberately skips root weight units
to avoid double shrink (`market-system.ts:499-507`).

**Stage 6 - wear (partial).** Structures carry `condition`, and root decay multiplies by
`rootStructureConditionFactor` (1x at condition 100 up to 2x at 0,
`storage-logistics.ts:216-219`). But the documented failed-asset .25 step
(`failedStorageSpoilageFactor`) is **not** applied to root stores - the root path uses the
condition factor only. A cellar whose linked asset is `failed` therefore does not get the
extra step a grain bin gets.

**Stage 7 - repair (partial).** `repair_structure` is exposed and restores condition/resale
through `applyStructureConstruction` (`infrastructure-assets.ts:1439-1560`), clearing
`stormDamagePct` only at 100. Handler-level double-claim safety was not re-probed.

**Stage 8 - winter and frost (partial).** Frost is applied at Night through
`applyRootFrostExposure` when a frost event is active (`agronomy.ts:2145-2153`) and is a
real lot-loss path, not a cosmetic alert. Storm damage caps at 40% and flood exposure at
15% via `applyStructureWeatherDamage`/flood helpers
(`infrastructure-assets.ts:122,125`). The 10-30 day sugar-beet clamp frost protection is
`protect_clamp` (`storage.ts:1856-1858`) and clamp condition is priced in decay
(`crop-quality.ts:1443-1446`); full event wiring was not re-probed.
