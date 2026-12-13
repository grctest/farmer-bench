# Stage 2 - Housing and siting (best and worst)

**Status: Partially functional (source-verified).** Freestall capacity, density-scaled welfare, tank temperature physics and the parlor gate are live. The bulk tank is not a hard prerequisite for collection, and its capacity cap applies only when a tank machine is owned.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| 40-head cap is the density denominator | welfare/heat/ammonia | `livestock-constants.ts#HERD_HOUSING_CAPS` in `livestock-welfare.ts#herdWelfare`, `heatFactorForHerd`, `ammoniaPpmForHerd` | derived | welfare band | premium | source-verified |
| Welfare reads persisted housing/density/bedding/care | observation, sale | `herdWelfare` (space 25/20/10/0, health 20 %, SCC band, facilities, bedding, care, yard siting) | housing, head, bedding | `get_herd_status` | processor floor 50 | source-verified |
| Tank temperature persisted and advanced each tick | tick | `dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#tankDumpShare`; `livestock-tick.ts#advanceHerdForTick` (`herd.tankTempC`) | `herd.tankTempC` | warm-tank notice | dump share of milk | source-verified |
| Target 3 C, safe max 4 C, full dump 9 C, +3 C/tick failure rise | readouts | `#TANK_TEMP_TARGET_C=3`, `#TANK_TEMP_SAFE_MAX_C=4`, `#TANK_TEMP_FULL_DUMP_C=9`, `#TANK_TEMP_RISE_PER_TICK_C=3` | tank state | `tankDumpNotice` (`WARM_TANK`/`COOLER_FAILURE`) | milk lost | source-verified |
| Full dump is a real loss | sale | `sellLivestockProduct` `tankDumpShare` -> `COOLER_FAILURE` at >= 1; graded dump discount otherwise | n/a | rejection | no receivable | source-verified |
| Tank temperature authority in sale | `sell_product` | `bulkTankObservation` -> `headWeightedTankTempC` (transitively live) | herd tank temps | `tankTempC` | dump share | source-verified |
| Bulk-tank capacity enforced | `collect` | `registry-livestock.ts` capacity check only when a delivered `bulk_tank` machine is bound/found; `BULK_TANK_CAPACITY_L=2000` | tank machine | `TANK_FULL` | none | source-verified |
| Parlor or robot required to milk | `collect` | `collectLivestock` `PREREQUISITE milking_parlor` unless `assetForRule('set_milking')` | machine state | refusal names `buy_machine` | none | source-verified |
| Pre-purchase guide | `get_livestock_guide` | `tools/livestock/livestock.ts#livestockGuide` (dairy cycle, TMR, prerequisites, forecast) | n/a | guide | n/a | source-verified |

## Trace

Housing binds a structure and an optional catalog freestall facility. The 40-head cap is the welfare/heat/ammonia denominator. The bulk tank is a machine with `milkCapacityL`; the Night tick advances its temperature from ambient heat leak, cooler failure and cooler capacity, and the sale path reads the head-weighted persisted temperature. Collection requires a parlor or robot but not a tank, so an agent with a parlor and no tank can still collect, and the capacity cap is skipped.

## Findings

- **DC-07 (Medium):** the bulk tank is not a hard prerequisite at collection.
  `collectLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`) checks
  parlor/robot and only checks tank capacity when a `bulk_tank` machine is found.
  Fix: require a delivered bulk tank for dairy milk collection (or refuse with
  `PREREQUISITE bulk_tank` and `enablingTool: buy_machine`), and derive the cold
  chain only from that tank.
  Positive regression: no tank -> refusal naming `buy_machine`.
  Negative regression: with a tank, collection and the capacity cap are unchanged.
