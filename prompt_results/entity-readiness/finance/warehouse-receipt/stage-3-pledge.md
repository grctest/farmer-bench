# Stage 3 — Pledge

**Stage verdict: fully functional.**

A pledge is recorded once under `COLLATERAL_PLEDGE_PREFIX`; a duplicate pledge is idempotent and cannot credit the borrowing base twice. An un-receipted stored lot is refused with a specific code and enabling tool.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `pledge_collateral` at `finance-credit.ts:747`; alias `record_collateral_pledge` at `finance-credit.ts:1339-1346`. Both provider-visible. |
| Reachable | Phase `M/A/E`; no cash prerequisite. Requires a resolvable machine, structure or receipted lot. |
| Executed | Handler `finance-credit.ts:753-857` → `recordCollateralPledge` (`lender.ts:640-651`) and `deriveCollateralFunds` (`lender.ts:746-764`). |
| Effective | `resolveCollateralValueCents` requires a warehouse receipt for inventory lots (`lender.ts:732-734`) and prices the lot through `collateralOutletLotDecision` (`lender.ts:737-742`). Headroom = min(60% of pledged value, pledged value) (`finance-credit.ts:819-822`, `credit.ts:865-884`). |
| Observable | Returns `collateralId`, `alreadyPledged`, `advancePct`, `collateralValueCents`, `borrowingHeadroomCents`, `ignoredArgs` (`finance-credit.ts:846-855`). |
| Settled | No cash movement; funds key `collateral_value:<id>` and applications marker persist. |
| Repeatable | `recordCollateralPledge` returns a copy unchanged when already pledged (`lender.ts:647-649`); the funds key is overwritten with the same value. |

## Trace

- Public tool: `pledge_collateral` (`finance-credit.ts:747`).
- Schema: `collateralId`/`collateral_id`, `loanId`/`loan_id`, `collateralValueCents` admitted through `V3_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:654-657`) and common keys.
- Handler: blank id → `VALIDATION_ERROR` (`finance-credit.ts:757-763`); stored lot without receipt → `INELIGIBLE_COLLATERAL` with `enablingTool:'record_warehouse_receipt'` (`finance-credit.ts:774-794`); unknown collateral → `UNKNOWN_COLLATERAL` (`finance-credit.ts:795-810`).
- Engine mutation: `recordCollateralPledge` appends `collateral_pledge:<id>` (`lender.ts:640-651`); `deriveCollateralFunds` rebuilds active collateral-value keys, skipping released liens (`lender.ts:746-764`).
- Scheduler/Night: pending pledges from approved credit settle in `settleDueCreditDisbursements` (`finance.ts:771-788`).
- Persisted state/invariant: applications markers + funds; no dedicated invariant.
- Observation/alert: `get_lender_status` lists `pledgedCollateral` (`finance.ts:1372-1381`); observation lists `pledgedLots` (`observe.ts:2897-2903`).
- Ledger/NAV: no posting; increases borrow headroom in `borrowOperatingLine` (`finance.ts:281-289`).

## Assessment

WR-02 is resolved: an un-receipted stored lot is refused before any pledge, and `record_warehouse_receipt` rejects unknown lots (`finance-credit.ts:1308-1311`). Duplicate pledge does not double the funds key. No defect found at this stage.
