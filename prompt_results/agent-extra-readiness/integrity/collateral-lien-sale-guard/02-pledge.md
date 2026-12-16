# Stage 2 — Pledge

Question: file lender documents so an asset becomes pledged collateral with no release.

## What works

- `src/farmbench/engine/lender.ts#recordCollateralPledge` (through the `record_collateral_pledge` alias in `src/farmbench/tools/registry/finance-credit.ts#creditAliasInvoke`) appends the pledge marker; `recordWarehouseReceipt` binds a pledge to stored lots; payoff and release markers are separate, so a pledge with no release blocks (source-verified).
- `pledgedCollateralValueCents` counts pledges that have no release, so released assets stop padding the borrowing base (`credit.ts`).

## What is broken or missing

- Nothing; the marker model is simple and durable in `programsState.applications`.

## Evidence

- Source-verified: `lender.ts#recordCollateralPledge`; `credit.ts#pledgedCollateralValueCents`.
