# Stage 9 — Interaction with the dairy enterprise it serves

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — milk chain tools | source-verified | `buy_livestock` (dairy cows), `manage_dairy action=bind_tank`, `manage_livestock action=collect` (pickup into a lot), `sell_product` (cash), `manage_dairy action=service_cooler/cool_tank`, all single entries in `TOOL_REGISTRY`; `lat.md/livestock.md#dairyBootstrapPath` publishes the reachability chain (buy cows → install parlor/tank through lead times → ration → Night dairy collect). |
| Reachable — milk flow into the buffer | source-verified | `engine/dairy-operations.ts#dailyMilkKg` (153, Wood curve, 1.15 for 3 milkings) and `#lactationCurveFraction` (142) feed `engine/livestock-tick-helpers.ts#productUnitsPerHead` (497), which lands in `herd.productUnits` via `advanceHerdForTick` (livestock-tick.ts:1613–1626). No parlor = no collect (`registry-livestock.ts:1252–1293` `MILKING_PARLOR_REQUIRED`/lease/grounded gates). |
| Executed — buffer → pickup → grade → cash | source-verified | `collect` books a `milk` lot at ledger-neutral catalog value (registry-livestock.ts:1772+); `sellLivestockProduct` grades components/SCC once via `milkComponentPricing` (dairy-operations.ts:1392) and applies `milkSettlementMultiplier`, posting cash/inventory/livestock_sales (registry-livestock-sales.ts:1245–1301, 1373+). `milkOutletBlock` (dairy-operations.ts:901) is the shared authority for processor and all six alternate outlets. |
| Executed — cooler-failure warms +3 °C/tick | source-verified | `events.json#cooler_failure` (p=0.25, 2 ticks) → `livestock.ts:419` → `dairyTankTick` (dairy-operations.ts:661) → `nextTankTempC` failure term `TANK_TEMP_RISE_PER_TICK_C = 3` (190, 235) → persisted `herd.tankTempC` (livestock-tick.ts:1808). |
| Executed — `tankDumpNotice` → real dumped volume + loss | source-verified | `tankDumpNotice` (dairy-operations.ts:693) emits `COOLER_FAILURE`/`WARM_TANK`; `observe-alerts.ts:1872–1879` raises the alert; at Night a full dump (`dumpShare ≥ 1`) zeroes `herd.productUnits` (livestock-tick.ts:1811) and posts `dumpedMilkLossCents` as `losses`/`livestock_sales` (627–654). A warm `collect` dumps the drawn units with code `COOLER_FAILURE` and no cash (registry-livestock.ts:1690–1737). A warm `sell_product` is refused with `COOLER_FAILURE` and `payableMultiplier = 0` (registry-livestock-sales.ts:1259–1265). |
| Executed — full tank blocks further milking | source-verified | `collect` `TANK_FULL` (registry-livestock.ts:1567–1580) and Night clamp (livestock-tick.ts:582–590) bound held units to 2,000 L; the Night production factor is not minted beyond the cap. |
| Effective — a log line is not the only consequence | source-verified | Milk removal is a herd-bucket/lot mutation plus a ledger posting; sales recognize inventory margin; a caller temperature/grade/price label is ignored (`MILK_OUTLET_OVERRIDE_KEYS`, `registry-livestock.ts:1672–1675`). |
| Observable / recoverable | partial | Temperature, cooler, dump share and the `COOLER_FAILURE` alert are disclosed; fill/headroom is not (**BT-HEADROOM-OBS**), so pickup planning is partly reactive. |
| Settled / durable | source-verified | Ledger balanced entries; invariants at dispatcher.ts:1620 and tick.ts:117; NAV machinery fold at scoring.ts:780. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `dailyMilkKg` → herd bucket → lot → grade → cash is live | source-verified | `dairy-operations.ts#dailyMilkKg`, `#milkComponentPricing`; `registry-livestock.ts:1772+`; `registry-livestock-sales.ts:1245+` |
| Cooler-failure event raises temp +3/tick | source-verified | `events.json#cooler_failure`; `livestock.ts:419`; `dairy-operations.ts#nextTankTempC` |
| `tankDumpNotice` leads to a dumped volume and a loss | source-verified | `dairy-operations.ts#tankDumpNotice`, `#dumpedMilkLossCents`; `livestock-tick.ts:627–654/1811`; `observe-alerts.ts:1872` |
| Full tank blocks further milking | source-verified | `registry-livestock.ts:1559–1583`; `livestock-tick.ts:582–590` |
| Every sale outlet shares one gate | source-verified | `dairy-operations.ts#MILK_ALTERNATE_OUTLETS`/`#milkOutletBlock` |

Back to [pack index](README.md).
