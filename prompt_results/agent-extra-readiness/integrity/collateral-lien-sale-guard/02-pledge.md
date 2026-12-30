# 02 — Pledge

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral` says an asset becomes pledged collateral once lender documents are filed and `recordCollateralPledge` records the pledge; without a `recordLienRelease` the lien cannot be cleared. A stored lot also needs a live warehouse receipt to be eligible collateral (`resolveCollateralValueCents` → `hasWarehouseReceipt`).

## Live path

1. `record_warehouse_receipt` (`src/farmbench/tools/registry/finance-credit.ts:1676`) calls `recordWarehouseReceipt`, writing `warehouse_receipt:<lotId>` to `programsState.applications`.
2. `pledge_collateral` (`finance-credit.ts:957`):
   - rejects a stored lot without a receipt with `INELIGIBLE_COLLATERAL` and `enablingTool: 'record_warehouse_receipt'`;
   - resolves value via `resolveCollateralValueCents` (`src/farmbench/engine/lender.ts:774`);
   - appends `collateral_pledge:<id>` through `recordCollateralPledge` (`lender.ts:680`), optionally binding `collateral_secured:<id>:<loanId>`;
   - writes `collateral_value:<id>` into `programsState.funds` and publishes borrowing headroom.

## What the probe observed (fixed seed 1)

| Step | Result |
|---|---|
| `record_warehouse_receipt {lotId: 'L-001'}` | `OK`, `receiptKey: 'warehouse_receipt:L-001'`, `valueCents: 120000`, `enablingTool: 'pledge_collateral'` |
| `pledge_collateral {collateralId: 'L-001'}` | `OK`, `collateralValueCents: 120000`, `advancePct: 60`, `borrowingHeadroomCents: 72000` |
| `get_lender_status` | `pledgedCollateral` shows `lienRelease: false`, `lienPayoff: false`, `pledged: true` |

Program markers after the probe: `warehouse_receipt:L-001`, `collateral_pledge:L-001`.

## Assessment

- Pledge mutation, value resolution, secured-loan binding and borrowing-base headroom all work and are exposed through public tools.
- No finding.
