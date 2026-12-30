# Gate 4 — Propagating

**Verdict: Partially functional (H4 dilution weakens cross-herd propagation; H1 cull hole).**
Evidence class: `source-verified`. No runtime probe.

## Required proof

One diseased cow reaches the common tank, the rest of the herd's milk, the calf/cull outlets, shared crew and milkhouse capacity.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `manage_livestock action=report_disease`; `buy_livestock` (introduce diseased/carrier risk via `advanceHerdDisease`); `manage_livestock action=collect`; `sell_product` (`milk`, `cull-cow`, `beef-calf`); `cull_livestock` | source-verified |
| Registration / availability predicate | livestock domain; phase `M/A/E`; Night disease tick | source-verified |
| Handler | `advanceHerdDisease` (per-herd merge, `herdSharesWaterWith` cross-herd water); `advanceHerdForTick`; `sellLivestockProduct`; `cull_livestock` | source-verified |
| Engine mutation | `applyDairyHpaiMilkHold` writes `milkHoldUntilTick` on the infected dairy herd; `mastitisSccUplift` raises herd SCC; `milkOutletBlock` reads `welfareHerds` and `settledForGate` (worst settled lot); `antibioticScreenPositive` blocks any sale when any `welfareHerds` member is positive | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` on Night with `sharedWater: herdSharesWaterWith(herd, state.livestock)`, `currentTick` passed to `advanceHerdDisease` | source-verified |
| Persisted state | `disease` on the herd (`pathogen`, `severity`, `daysRemaining`, `quarantined`), `milkHoldUntilTick`, `scc`, `mastitis`, `treatments`; milk lot frozen `scc`/`grade` | source-verified |
| Observation / alert | `HerdObservation.milkHold` (active, untilTick, remainingTicks); `get_herd_status`; `enterpriseAlerts` `herd:<id>:attrition_risk`; sale `MILK_HOLD` payload with `remainingTicks` | source-verified |
| Recovery action | `manage_livestock action=standstill_status`; treat; `report_disease`; `cull_livestock`; `buy_livestock` replacement | source-verified |
| Buyer / disposal gate | `livestockProductGateBlock` (`MILK_HOLD`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`), `milkOutletBlock`, `lotGradeHoldQuarantineBlock`; `cull-cow`/`beef-calf` via `livestockSaleGate` | source-verified |
| Ledger / NAV settlement | Full dump posts `dumpedMilkLossCents`; culled head posts `removeHeadAndValue` write-off; treatment posts `veterinary`/`cash`; replacement posts purchase cost | source-verified |
| Exact source symbol | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `#herdSharesWaterWith`, `#DAIRY_ADDED_PATHOGENS`; `src/farmbench/engine/livestock-reportable.ts#applyDairyHpaiMilkHold`; `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `#bulkTankObservation`, `#milkOutletBlock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |

## Gate verdict detail

- **HPAI to the tank:** a `high_path_ai` dairy herd gets `milkHoldUntilTick = currentTick + 56`; `livestockProductGateBlock` returns `MILK_HOLD` for any milk lot whose `lineageHerds` include the held herd. A mixed-load sale is blocked and the case surfaces in `HerdObservation.milkHold`.
- **One positive screen:** `sellLivestockProduct` rejects any milk sale while any dairy `welfareHerds` member has `antibioticScreenPositive === true`, so a positive cow in one herd blocks the whole sale.
- **Calf/cull outlets:** `speciesIdsForLivestockProduct('cull-cow')` = `['dairy_cow','beef_cow_calf']`; `sellLivestockProduct`'s `livestockProductGateBlock` runs the same `livestockSaleGate` (quarantine/standstill/withdrawal/clinical sick).
- **Common-tank temperature propagation is diluted:** `headWeightedTankTempC` is a head-weighted **mean**. A 1-head 12 °C herd with a 39-head 3 °C herd yields ≈ 3.2 °C, so the sale `TEMPERATURE` block does not fire (H4). `bulkTankObservation` is the single temperature authority on sale; collect still reads only the collecting herd's own `tankTempC` (`herd.tankTempC ?? 3`).
- **Cull hole:** if the infected/culled herd is removed from `state.livestock` while a lot remains, `welfareHerds`/`lineageHerds` are empty and the hold/screen gates disappear (H1).
- Shared crew/milkhouse capacity: `manage_livestock` collect computes `milkingHours`/`milkingWageHours` and gates on worker availability (`workerAvailable`, `workerWithinDailyShiftCap`, `operatorQualifiedForOperation`), but the parlor session counter is reset on every collect, so the parlor does not water-fill across herds (M2).

## Regressions for this gate

- **N-G1 (negative):** a held HPAI herd's milk lot returns `MILK_HOLD` at `sell_product`; a clean herd's lot with the same path is allowed only after the shared antibiotic screen is cleared.
- **P-G1 (positive):** with two clean herds, `bulkTankObservation([cool, cool]).coolingOk === true`; with one warm herd, the aggregate must not silently pass (currently only when the warm herd is not out-weighted).
