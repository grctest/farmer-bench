# Stage 6 - Sale

Does `manage_livestock action=collect product=milk unit=kg` mint a raw lot and `sell_product product=milk` enforce withdrawal/SCC/temperature parity, ignore caller overrides, price spoilage, post cash and accept the processor load?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Collect | `manage_livestock action=collect product=milk unit=kg` | `manageLivestock` -> milking gate (`checkLivestockSaleAllowed`, `saleGateForHerd`), `milkAndBlock` with `herd.tankTempC`, `deriveMilkComponents` + `milkComponentPricing`, lot mint `LIV-<herd>-<year>-<day>-<phase>-<postings+1>` | `herd.productUnits`, inventory lot | ledger-neutral lot at catalog value | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| kg booking | - | `unit: 'kg'` converts at the published lb/kg rate for a processing-ready raw lot (`asRawKg`, `rawInputProductId`); rejects when the catalog unit is not lb | - | - | same | source-verified |
| Tank capacity | collect | `bulkTankOccupancyLitres({lots, herds})` vs bound tank `milkCapacityL`; refuses only when `usedL > capacityL` | - | - | `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres` | source-verified |
| Sale gate | `sell_product product=milk` | `milkOutletBlock` over `welfareHerds` with `tankTempC: bulkTankObservation(welfareHerds).tankTempC` (head-weighted average), `scc` from settled lots or live average, lot block, antibiotic screen | lots | alternate outlets share the same gate | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` | source-verified |
| Temperature block | sale | `milkAndBlock(..., {tankTempC: milkTankTempC, sccLimit: 400})` -> block at > 4 C (`COOLER_FAILURE`) | - | - | `#milkAndBlock` | source-verified |
| SCC block | sale | SCC > 400 -> `SCC_DUMPED`; withdrawal -> `WITHDRAWAL_BLOCKED` | dumped units decremented on collect | - | same | source-verified |
| Caller overrides | sale | `tankTempC` and `MILK_OUTLET_OVERRIDE_KEYS` echoed in `ignoredArgs`/`ignoredCallerArgs`, never read | - | - | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestockProduct` | source-verified |
| Settlement | sale | `milkSettlementValueCents(...)` once; cash posted | - | cash/income | `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents` | source-verified |

## Findings

- **F1 (Medium): the collect and sale temperature authorities are not identical.** Collect gates the specific herd's `herd.tankTempC` (`registry-livestock.ts` line ~1678), while sale gates the head-weighted average over every dairy herd with a tank (`bulkTankObservation(welfareHerds)`), documented as a "Single temperature authority ... for both the gate". With multiple herds, a warm herd can be masked by cool ones at sale (or a clean load blocked by another herd's warm tank). Fix: use one authority in both paths - either the head-weighted bulk-tank temperature everywhere or a per-herd gate on both.
- **F3 (Medium): bulk-tank capacity is a soft gate with an off-by-one.** Only collection compares occupancy with capacity, and it refuses only when `usedL > capacityL`; production keeps adding milk to herd buckets (no capacity check or spill in `livestock-tick.ts`), and no invariant bounds occupancy. At exactly capacity a collection succeeds and the tank then exceeds its 2,000 L. Fix: check `usedL + incomingL > capacityL`, enforce the cap in the tick with a documented dump/spill consequence, and add an invariant.
- Correct: caller `tankTempC` and price/grade overrides are ignored and echoed; all alternate outlets share `milkOutletBlock`; withdrawal, SCC and temperature use the same 400/4 C thresholds at collect and sale; components are priced once at settlement.

Note: because `milkAndBlock` refuses any tank above 4 C, the graded `dumpShare` discount computed by `milkOutletBlock` is never applied to a saleable load; dump share only reduces production at milking. Harmless but worth documenting.
