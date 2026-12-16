# Stage 6 — Sale

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `manage_livestock action=collect product=milk unit=kg` mint raw lots and `sell_product product=milk` enforce withdrawal/SCC/temperature parity without caller overrides or double pricing?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock action=collect product=milk unit=kg`; `sell_product product=milk` |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (collect), `#sellLivestockProduct` |
| Engine | `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` (grade/hold/quarantine/tank dump once for processor + alternates), `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` |
| Units | `unit=kg` books a raw processing lot: catalog quotes lb, converted at `LB_PER_KG`, settled value unchanged (ledger-neutral) |
| Capacity | `bulkTankOccupancyLitres` from unsold milk inventory plus herd buckets; tool-side check at `registry-livestock.ts:1552-1572` with `usedL > tank.milkCapacityL` → `TANK_FULL` naming `sell_product`
| Caller overrides | caller `tankTempC` and price keys ignored/echoed; grade/hold derived from persisted state
| Persisted state | raw milk lots, herds
| Observation/alert | `TANK_FULL` with enabling tool
| Ledger/NAV | sale proceeds post once; inventory margin recognized later
| Invariant | `assertLivestock` — no milk-occupancy bound
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Gap (MC-02b)
- The capacity comparison uses `>` so a tank exactly at capacity is accepted; the next collect can exceed it.
- There is no invariant bounding `milkUsedL` at `milkCapacityL`, so a state written by any other path (or a second herd) can exceed capacity without failing the nightly gate.
- Occupancy is checked only in the collect handler, not at sale (a sale frees space correctly, but nothing forces the readout to agree).
