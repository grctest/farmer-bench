# Stage 2 — Opening and eligibility (collateral/lien)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Real collateral only | `resolveCollateralValueCents` requires a machine, structure or lot; else `UNKNOWN_COLLATERAL` | Pass |
| Stored grain receipt | Stored lot without a live warehouse receipt → `INELIGIBLE_COLLATERAL` with `enablingTool: record_warehouse_receipt` | Pass |
| Idempotent pledge | `recordCollateralPledge` returns unchanged when already pledged; result reports `alreadyPledged` | Pass |
| Value state-derived | Value from the asset, persisted under `collateralValueKey`; caller `collateralValueCents` echoed as ignored | Pass |
| No cash posted | Pledge is a lien record, not a cash event | Pass (by design) |
| Rejected opening posts nothing | All rejections return the original state | Pass |

Trace: `pledge_collateral` → `src/farmbench/engine/lender.ts#recordCollateralPledge`, `#resolveCollateralValueCents`, `#hasWarehouseReceipt`. No finding.
