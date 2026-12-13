# Stage 7 - Safety, PPE and health

Stage verdict: **Fully functional** technically.

Injury removes availability, and SCC, mastitis, bulk-tank temperature and antibiotic withdrawal are real persisted gates with specific rejections and no revenue minted for a blocked load.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Injury | `rollInjury` (labor-system.ts:269-330); [[src/farmbench/engine/labor.ts#workerAvailable]] removes injured hands (470-484); recovery at Night (712-731). |
| SCC / mastitis | `milkAndBlock` with `sccLimit 400` at collect (dairy-operations.ts:786-850; registry-livestock.ts:1675-1700); `SCC_DUMPED`; mastitis pressure from missed milking and bedding (dairy-operations.ts:1032-1120). |
| Bulk-tank temperature | `dairyTankTick`/`nextTankTempC`/`tankDumpNotice` (dairy-operations.ts), tank state advanced in the Night herd tick (livestock-tick.ts:1520-1545); collect blocks on persisted `herd.tankTempC` (registry-livestock.ts:1670-1700). |
| Withdrawal | `saleGateForHerd`/`checkLivestockSaleAllowed` block collect and sale; `WITHDRAWAL_BLOCKED` with remaining ticks and cause (registry-livestock.ts:1616-1660); treated animals are per-head blocked.
| Residue / screen | A positive screen rejects with `ANTIBIOTIC_SCREEN_POSITIVE` before inventory is consumed (registry-livestock.ts:1518-1540).
| No mint on reject | The blocked branch decrements the herd bucket and returns without creating a lot (registry-livestock.ts:1700-1730).

## Findings

None.
