# Stage 5 — Operation, capacity, buffers and energy

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — pickup/collect and dump paths | source-verified | `manage_livestock action=collect` (livestock domain, shared handler), `manage_dairy action=cool_tank`/`service_cooler`/`get_dairy_status` (`tools/registry/animal-care.ts#manageDairy` 1922+), `sell_product` (`tools/livestock/registry-livestock-sales.ts`), `lay_up_machine`. All registered once in `TOOL_REGISTRY`. |
| Reachable — buffer fills from real milk | source-verified | `engine/dairy-operations.ts#dailyMilkKg` (153) is the live Wood-curve yield; `engine/livestock-tick.ts#advanceHerdForTick` folds per-head units into `herd.productUnits` via `productUnitsPerHead` (`livestock-tick-helpers.ts:497`), with lactation, SCC, mastitis, missed sessions, TMR and parlor-condition factors. `collect` books those units into a `milk` inventory lot at ledger-neutral catalog value (registry-livestock.ts:1772+). |
| Executed — 2,000 L cap and same persisted volume | source-verified | `BULK_TANK_CAPACITY_L = 2000` (dairy-operations.ts:524); `#bulkTankOccupancyLitres` (550) sums unsold milk lots + dairy herd `productUnits` in litres; `collect` refuses `TANK_FULL` at `usedL > capacityL` (registry-livestock.ts:1559–1583); Night clamps `productUnits` to `milkLitresToUnits(2000)` (livestock-tick.ts:582–590). Note: `engine/storage-logistics.ts#storageCapacityAvailable` (762) is the generic bin/structure helper, **not** the milk authority; the milk volume is the `bulkTankOccupancyLitres` seam shared by collect and Night. |
| Executed — empty only by pickup or dump | source-verified | `collect` decrements the herd bucket and books a lot; `sellLivestockProduct` consumes lots (registry-livestock-sales.ts:1301+); a warm collect (`milkAndBlock` TEMPERATURE) dumps drawn units without cash (registry-livestock.ts:1690–1737); a Night full dump zeroes `herd.productUnits` and posts a loss (livestock-tick.ts:627–654, 1811). |
| Effective — cooler-failure event is a real state change | source-verified | `catalog/data/events/events.json#cooler_failure` (p=0.25, 2 ticks) is read by `engine/livestock.ts#updateLivestock` (419) and the identical `observe-alerts.ts` authority (1858); `dairyTankTick` warms +3 °C/tick, `tankDumpNotice` emits `COOLER_FAILURE`/`WARM_TANK` (dairy-operations.ts:693), and `observe-alerts.ts:1872–1879` raises a high-severity alert with `enablingTool: manage_dairy`. |
| Effective — dumped volume is a saleable loss, never cash | source-verified | Night: `dumpedMilkLossCents` (dairy-operations.ts:1356) quotes foregone Class III value and posts `losses`/`livestock_sales` (livestock-tick.ts:640–652). Collect block: units are removed with code `COOLER_FAILURE`/`SCC_DUMPED`, no lot, no cash. Sale: `milkOutletBlock` refuses `DUMPED`/`COOLER_FAILURE` with `payableMultiplier = 0` and a 2,500¢ disposal cost (dairy-operations.ts:961, 950; registry-livestock-sales.ts:1259–1265). |
| Observable — pickup timing | partial | Temperature, cooler capacity, `holdsTarget`, `dumpShare` are published; fill/headroom is not — **BT-HEADROOM-OBS**. The collect `TANK_FULL` rejection discloses volumes reactively. |
| Settled — power/service cost through ledger | source-verified | `service_cooler` posts `COOLER_SERVICE_COST_CENTS = 4,500` to `repairs`; `cool_tank` posts `COOL_TANK_COST_CENTS = 900` to `utilities` via `payCost` (animal-care.ts:2021, 2055); scheduled maintenance posts the condition-gain quote floored at NAV (machinery.ts#machineMaintenanceCostCents 253; machinery-system.ts:2723). No implicit free power. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Milk is real (`dailyMilkKg` → herd bucket → lot) | source-verified | `dairy-operations.ts#dailyMilkKg`; `livestock-tick.ts#productUnitsPerHead`; `registry-livestock.ts:1772+` |
| 2,000 L blocks further milk instead of minting phantom milk | source-verified | `dairy-operations.ts#BULK_TANK_CAPACITY_L`/`#bulkTankOccupancyLitres`; `registry-livestock.ts:1559–1583`; `livestock-tick.ts:582–590` |
| Cooler-failure event changes state and emits `tankDumpNotice` | source-verified | `events.json#cooler_failure`; `livestock.ts:419`; `dairy-operations.ts#tankDumpNotice`; `observe-alerts.ts:1854–1880` |
| Dumped milk is a posted loss, not converted to cash | source-verified | `livestock-tick.ts:627–654`; `dairy-operations.ts#dumpedMilkLossCents`/`#milkOutletBlock` |
| Service/power costs post to the ledger | source-verified | `animal-care.ts:2021/2055`; `machinery.ts#machineMaintenanceCostCents` |

## Findings and notes

- **BT-HEADROOM-OBS** (Medium, open): pickup timing is an economic decision the agent cannot fully ground because fill/headroom is not observed. Fix cited in `findings-and-fixes.md`.
- **BT-REPAIR-ACCEPTS-MILK** (Medium, open): the collect fallback can select an out-of-service/grounded tank; see stage 7.

Back to [pack index](README.md).
