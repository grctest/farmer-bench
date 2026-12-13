# Stage 9 - Milker duties and interactions with herds, milk, machines and stakeholders

Stage verdict: **Partially functional**.

The parlor round reaches real state: it draws the herd's milk bucket, creates a priced lot, wears the parlor, fills the bulk tank and stamps the session. The hours it charges are inflated.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Milk draw | `resolveProductUnitDraw` from the herd bucket, decremented on success (registry-livestock.ts:1544-1560, 1870-1890). |
| Priced lot | `milkComponentPricing` with the milker's `workerSkillFactor`, persisted as `netPriceMultiplier`/`milkFatPct`/`scc` on the lot (registry-livestock.ts:1746-1760, 2010-2070); sale blends the settled lots (registry-livestock-sales.ts:340-400, 1178-1200). |
| Tank | Capacity gate in litres (`TANK_FULL`, registry-livestock.ts:1560-1600); occupancy by `bulkTankOccupancyLitres` (dairy-operations.ts). |
| Parlor wear | `linerHours` grows by the charged hours (registry-livestock.ts:1855-1868). |
| Observation | Milking status with due/done/missed, tank temp, SCC, withdrawal ticks, qualified crew and enabling tool (observe-views.ts:4680-4720). |

## Findings

- **MILK-02 (Medium)** - per-call hours are the whole day's parlor hours (registry-livestock.ts:1313), and those same hours drive parlor liner wear and the daily seam.
- **MILK-03 (Low)** - the stall gate counts far fewer cows than the call actually milks.
