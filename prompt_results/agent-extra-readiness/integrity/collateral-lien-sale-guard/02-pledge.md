# Stage 2: Pledge

**Agent goal:** file the documents that make a real asset pledged collateral (with no release), so the pledge raises borrowing headroom and is visible to later sale guards.

## Documented contract

- `lat.md/finance.md#Lender covenants and collateral` (line 47): `recordCollateralPledge`, `recordLienRelease` and `lienSaleGuard` govern pledged assets; `credit.ts#pledgedCollateralValueCents` skips ids with a recorded release.
- `lat.md/finance.md` line 35: `creditPledgeView` is a read-only view of pending credit disbursements with `pledgedIds` from a positive `credit_<id>_pledge` funds value.
- `lat.md/finance-night.md#Settlement trust boundaries` (line 61): `recordWarehouseReceipt` binds collateral to stored lots.

## Live tool surface

| Step | Tool / symbol | Chain |
| --- | --- | --- |
| File a warehouse receipt | `record_warehouse_receipt` | `finance-credit.ts` tool at 1362 → `lender.ts#recordWarehouseReceipt` (178) → `programsState.applications` gets `warehouse_receipt:<lotId>` (191-197). |
| Pledge an asset | `pledge_collateral` (alias `record_collateral_pledge`) | `finance-credit.ts` tool at 781 (alias 1409 via `creditAliasInvoke`) → `resolveCollateralValueCents` (lender.ts 706) → `recordCollateralPledge` (lender.ts 637) → funds `collateral_value:<id>` (849-853). |
| Pledge via a credit request | `request_credit` `collateralId` | `finance-credit.ts` 492-514 writes `collateral_pledge_pending:<scheduledId>:<collateralId>`; at disbursement `finance.ts#settleDueCreditDisbursements` (960-1044) calls `recordCollateralPledge` (1000-1015). |
| Read the pledge | `get_lender_status`, `observation.lender` | `finance.ts` 1647-1656; `observe.ts#lenderObservation` 3954-4000. |

## What works

- **Pledge is real and state-derived.** `pledge_collateral` refuses a stored lot without a live warehouse receipt (`INELIGIBLE_COLLATERAL`, finance-credit.ts 808-829) and refuses an id that does not resolve to a real machine, structure or receipted lot (`UNKNOWN_COLLATERAL`, 830-845). The value is resolved from state, never from `collateralValueCents` caller args (800-807 echo them as ignored).
- **Idempotent.** `recordCollateralPledge` returns the same applications when already pledged (lender.ts 644-646).
- **Pledged value feeds the borrowing base.** `deriveCollateralFunds` rebuilds `collateral_value:` keys from live pledges and skips released ids (lender.ts 773-791); `borrow_operating_line` reads the headroom at draw time (finance.ts 389-397).

## Gaps for the AI agent

- **Pending pledge is advisory-only (M4).** The `collateral_pledge_pending:` marker is not read by `isCollateralPledged` (lender.ts 629-634), so the asset can be sold between `request_credit` and disbursement. At disbursement the pledge is recorded with no check that the asset still exists or resolves (`finance.ts` 998-1015 calls `recordCollateralPledge` blindly); a caller-named bogus id becomes a permanent pledge marker.
- **`creditPledgeView` reads a key no writer sets (M4).** `creditPledgeView` (credit.ts 861-890) reads `credit_<scheduledId>_pledge`; `creditDisbursementPledgeKey` (851) has no writer anywhere in `src/`. The real marker is the applications `collateral_pledge_pending:` entry, so the documented view always reports empty. It is exposed in a tax tool payload (`finance-tax.ts` 259).
- **Pledge id is not canonical (M2).** `resolveCollateralValueCents` accepts a machine by `machineId` *or* `equipmentId` (lender.ts 711-715). A pledge filed against the catalog `equipmentId` is invisible to `sell_machine`/auction guards, which key only on `machineId`.
- **No invariant ties a pledge to a live asset.** `assertProgramsState` (invariants-extra.ts 1970) validates marker syntax and duplicates but does not require a pledge to resolve. Once the pledged lot is consumed (haul, processing), the pledge survives as an orphan while the replacement asset is unpledged.

## Verdict

Pledging is exposed, reachable and mutates real state with real headroom. The pending-credit pledge path and the non-canonical collateral id undermine the guarantee that the pledged thing is the thing later guarded. Findings: M2, M4.
