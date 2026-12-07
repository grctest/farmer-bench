# Gate 01 — Triggerable and reachable

A public path can create each storage/cold-chain failure; no helper-only scenario is counted.

| Surface | Public tool/action and schema | Engine mutation | Evidence |
|---|---|---|---|
| Grain wet intake | harvest completion stamps a wet-holding clock (`withWetHoldingClockAtHarvest`), then `manage_storage` | `wetHoldingClockAtHarvest` writes `wetHoldingHours`/`wetHoldingLimitHours` from catalog safe moisture | source-verified `drying.ts:1265-1307` |
| Grain drying/aeration | `manage_storage` → `dryGrainLot` (`storage.ts:1233` for aeration) | moisture, quantity shrink, grade, heat-damage stamp | source-verified `drying.ts:450-603`, `:1712` |
| Overfull / unclean bin | `manage_storage` + bin prep; storage capacity tools | `binPrepSpoilageMultiplier`, bin-mixing spread | source-verified `market-system.ts:518-537` |
| Milk warm / missed pickup | milking and collection tools; `collectLivestock` | `dairyTankTick`, `tankDumpNotice`, `pickupMisses` | source-verified `livestock-tick.ts:613,1523` |
| Forage wet bale | bale/store forage action | `foragePriceFactor`, storage class | source-verified `state/storage-state.ts:129`, `forage.ts:680` |
| Produce/flower overhold | harvest + store | `storageQuality`, flower grade snapshot | source-verified `crop-quality.ts:1218`, `agronomy.ts:2139` |
| Honey held/tainted | harvest + storage | `apiaryStorageQuality` drift | source-verified `apiary-quality.ts:310,339`, `bees-winter-storage.ts:108` |
| Fish poor health | pond operations | `fishPondStatus`, `fishGrade` | source-verified `animal-enterprises.ts:386,395,1356` |

Predicates are registration/availability in the tool registry; each named tool is dispatched
through `src/farmbench/runner/dispatcher.ts#invokeTool`. Wet-holding only stamps when the lot is
wetter than the handling profile's safe ceiling and the profile publishes a positive holding
window (`drying.ts:1265-1298`), so a dry lot is not spuriously tagged.

Verdict: **pass** (source-verified reachability). Runtime reachability not re-probed.
