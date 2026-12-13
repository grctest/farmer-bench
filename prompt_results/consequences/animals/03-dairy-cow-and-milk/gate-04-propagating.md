# Gate 4 - Propagating

**Verdict: Partially functional.** A diseased or high-SCC cow reaches the commingled tank, the whole herd's milk and the calf/cull outlets through real call sites. Two propagation details are weaker: a warm herd only contaminates the load at the head-weighted sale gate, and there is no separate bulk-tank hygiene carrier.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=collect`, `milk_screen`, `treat`; `sell_product`; `buy_livestock` |
| Registration/availability predicate | Dairy herd with a delivered parlor; shared tank |
| Handler | `collectLivestock`, `sellLivestockProduct`, `headWeightedTankTempC` |
| Engine mutation | Herd `scc`, `mastitis`, `tankTempC`, `antibioticScreenPositive`, `milkHoldUntilTick`; lot `milkQuality`; herd `productUnits` |
| Scheduler/Night caller | Night tick SCC/mastitis/tank; collect; sale |
| Persisted state | Per-herd dairy fields, milk lots, machine state |
| Observation/alert | Tank/dump notices, SCC issues, hold status |
| Recovery action | Treat, cool, dump, separate clean cows by `animalIds` |
| Buyer/disposal gate | `milkAndBlock` per collection; `milkOutletBlock` and `headWeightedTankTempC` at sale |
| Ledger/NAV settlement | Dump losses and sale revenue |
| Exact source symbol | `headWeightedTankTempC` (`dairy-operations.ts:495`), `bulkTankObservation` (`:515`), `aggregateMilkLotQuality` (`:1321`), `blendMilkSettlementMultiplier` (`:1360`) |
| Evidence class | source-verified |

## Real links

- **Cow -> herd -> tank:** Night mastitis/SCC changes are written on the herd (`livestock-tick.ts:1040-1071`); collection derives components from herd SCC and stamps them on the lot (`registry-livestock.ts:1740-1765,1980-2010`).
- **Commingled herds:** the sale path computes one head-weighted tank temperature across welfare herds (`headWeightedTankTempC`), deliberately unclamped so one warm herd cannot be averaged away (`dairy-operations.ts:489-512`, `livestock-systems.md` Gate text).
- **Lot aggregation:** shipment quality is quantity-weighted across lots and SCC is the worst lot, so a clean lot cannot mask a dirty one (`aggregateMilkLotQuality:1321-1350`); settlement is blended per consumed lot (`blendMilkSettlementMultiplier:1360-1385`).
- **Calf/cull outlets:** the same herd health/withdrawal truth gates `beef-calf` and `cull-cow` through `livestockSaleGate`.
- **Crew/milkhouse capacity:** milking binds parlor stalls (`PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`) and milker hours (`registry-livestock.ts:1290-1435`).

## Gaps

- A herd's warm tank does not taint the stored milk at collection; the temperature block is only at sale via the weighted temperature. A warm load can still be collected and later refused/dumped.
- No bulk-tank wash/hygiene state exists: `tank_check` records care stamps only and no tank-cleanliness field feeds grade or spoilage. Contamination is carried by lot `quarantined` stamps (product spill) and machine condition, not by a dirty tank.
