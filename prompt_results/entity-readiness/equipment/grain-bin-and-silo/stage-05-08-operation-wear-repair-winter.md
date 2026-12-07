# Stages 5-8: operation/capacity, wear/service/breakdown, repair, winter/storm

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 Operation | `store_grain`, `manage_storage move`, `aerate` | storage domain | `storage.ts` (1875), `moveStorageLot` (1393), `aerateStorage` (1226) | lot assign / move / moisture change | Night shrink | `storageStructureId`, `quantity`, `moisturePct` | capacity refusal `UNSAFE_STORAGE` | fan cost `utilities` | `storage-logistics.ts#storageCapacityAvailable` (753) | source-verified |
| 5 Overflow | move capacity check | n/a | `rootMoveResult` (439) / grain path | none on refusal | n/a | unchanged on refuse | `storageOverflowBu` in data | none | `storage-logistics.ts#storageOverflowBu` (961) | source-verified |
| 6 Wear | inspection path | infrastructure | `inspectInfrastructureAsset` (876) | condition/failed stamp | event/Night driver (not traced) | `failed`, `conditionPct` | infrastructure notice | repair cost | `infrastructure-assets.ts#failedStorageSpoilageFactor` (1172) | source-verified |
| 6 Failure effect | Night shrink | every ruleset | market Night pass | prepMultiplier *= failed factor | `market-system.ts:527` | lot quantity | n/a | storage loss | `infrastructure-assets.ts:1189-1194` | source-verified |
| 7 Repair | `repair_structure` | machinery-repair domain | `machinery-repair.ts#repairStructureToolEntries` (410) | restore condition, clear storm only at full | work order | `stormDamagePct` | notice | repair debit once | `applyStructureConstruction` (1439) | source-verified (partial) |
| 8 Storm | event damage | event driver | `applyStructureWeatherDamage` (1233) | condition -damagePct (cap 40) | event phase | `stormDamagePct`, resale write-down | `STRUCTURE_STORM_DAMAGE` notice | NAV via resale | `infrastructure-assets.ts` (1219-1365) | source-verified |
| 8 Flood | `protect_assets_from_flood` (infrastructure) | infrastructure domain | `protectAssetsFromFlood` (1569) | stamps `floodProtected` | flood exposure night | `floodProtectedThroughDay` | notice | 25000c sandbagging | `infrastructure-assets.ts#protectAssetsFromFlood` | source-verified (helper) |

## Trace notes

**Stage 5 - operation and capacity (functional with caveats).** Capacity is enforced in
bushels for grain (`storageCapacityAvailable`) and in hundredweight for roots
(`rootOccupancyCwt`, `storage-logistics.ts:253-269`). Overfill returns a coded envelope
with the overflow figure and leaves state unchanged (`rootMoveResult`,
`storage.ts:439-511`; `storageOverflowBu`, `storage-logistics.ts:961-969`). Night shrink
removes real bushels (`market-system.ts:561-621`). Aerate mutates moisture and value and
posts a fan cost (`drying.ts#aerateGrainLot`, 1712-1839).

**Stage 6 - wear and breakdown (partial).** `inspectInfrastructureAsset` rolls failure
from condition and overdue days (`infrastructure-assets.ts:876-927`). A failed
`grain_bin`/`silo` asset raises spoilage by 0.25 per failure, capped at 2x
(`infrastructure-assets.ts:1156-1200`). But the effect is only applied to a lot's own
structure through the `infrastructureAssetId` link, and the opening hopper has none
(see stages 1-4). So the .25 step is live as code but unreachable for the opening hopper
bin.

**Stage 7 - repair (functional, partial trace).** `repair_structure` is provider-visible
(`machinery-repair.ts:410`). `applyStructureConstruction` restores condition, recomputes
resale from a stable basis, clears `stormDamagePct` only when condition reaches 100
(`infrastructure-assets.ts:1495-1499`) and clears a linked failed asset
(`infrastructure-assets.ts:1510-1528`). I did not trace the cash/idempotency preconditions
inside the handler, so double-claim safety is **not re-probed**.

**Stage 8 - winter and storm (partial).** Storm damage is capped at
`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:122,1255-1260`) and the
same cap applies to infrastructure assets (1315-1320). Flood exposure is capped at 15%
(`MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, line 125). `protectAssetsFromFlood` stamps
machines, structures and infrastructure assets with a bounded protection window
(`infrastructure-assets.ts:1569-1611`). The event-to-damage wiring for the hopper during
winter was not re-probed.
