# Stage 3 — Pledge (warehouse receipt)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Pledge recorded once | `recordCollateralPledge` appends `COLLATERAL_PLEDGE_PREFIX + id` only if absent; result reports `alreadyPledged` | Pass |
| Duplicate fails closed | Second pledge returns the same state, no second headroom credit | Pass |
| Receipt prerequisite | `pledge_collateral` returns `INELIGIBLE_COLLATERAL` with `enablingTool: record_warehouse_receipt` for an un-receipted stored lot (prompt WR-02 resolved) | Pass |
| Value persisted | `collateralValueKey(collateralId)` written to funds; caller value echoed as ignored | Pass |
| Ledger untouched | Pledge is a lien record; no cash posting | Pass |

Trace: `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral`; `src/farmbench/engine/lender.ts#recordCollateralPledge`. No finding.
