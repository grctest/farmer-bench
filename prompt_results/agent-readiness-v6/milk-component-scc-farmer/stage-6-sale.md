# Stage 6 — Sale (partially functional)

Collection and sale share lot truth, withdrawal and SCC checks and reject caller prices; the temperature gate is not actually symmetric.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=collect` (`tools/livestock/livestock.ts#livestockToolEntries`); `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`) |
| Reachable | Pass | source-verified | livestock domain; `LIVESTOCK_ONLY_TOOLS` includes `sell_product` (`registry.ts`) |
| Executed | Pass | source-verified | `checkLivestockSaleAllowed` (`livestock-health.ts`), `matchingWithdrawalActive` (`food-safety.ts`), `livestockSaleGate` (`livestock-sale-gate.ts`) |
| Effective | Fail | source-verified | sale clamps `tankTempC` at 4 °C before `milkAndBlock`, so `blockReason:'TEMPERATURE'` is unreachable; dump share is applied later from the unclamped value |
| Observable | Pass | source-verified | `COOLER_FAILURE` and `ANTIBIOTIC_SCREEN_POSITIVE` codes with enabling tools |
| Settled | Pass | source-verified | balanced cash/receivables; lot lineage freezes SCC/components at collection (`:759-773`) |
| Repeatable | Pass | source-verified | seeded residue test |

## Trace

The sale handler computes `milkTankTempC` as a head-weighted average over dairy herds (`:732-743`), then calls `milkAndBlock` with `tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` (`:773`) — always <=4 °C, so `tankCoolingOk(...)` is always true and the advertised `TEMPERATURE` block cannot fire. Later, `tankDumpShare(milkTankTempC)` grades a partial/full dump and `dumpShare >= 1` returns `COOLER_FAILURE`. `gateScc` uses settled lot SCC at collection (`:759-760`), so a later herd spike cannot regrade a collected lot. Withdrawal uses `checkLivestockSaleAllowed` over all herds.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Unified withdrawal/SCC gate | source-verified | `livestock-sale-gate.ts`, `registry-livestock-sales.ts:728-773` |
| Caller tank temperature ignored | source-verified | `registry-livestock-sales.ts:730` comment, `registry-livestock.ts:1644` |
| Temperature block unreachable at sale | source-verified | `registry-livestock-sales.ts:773`; `dairy-operations.ts#milkAndBlock` :461 |

Finding: MC-01. No runtime probe.
