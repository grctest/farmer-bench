# Stage 3 — Borrowing base

## Question

Does `collateralAdvanceCents` expand the available credit once per pledge, and
does a duplicated or stale pledge fail closed?

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1).
- Outcome: **Works; reporting lags the draw path.**

## What works

- `collateralAdvanceCents` (`src/farmbench/engine/lender.ts:366`) advances
  `ADVANCE_RATE_PCT` (0.60, `COLLATERAL_ADVANCE_PCT / 100`) on eligible
  collateral. A 460,000c receipted lot yields `borrowingBaseCents: 276000`
  (`probe-collateral-loop.seed1.out`).
- The draw ceiling is enforced with pledged headroom in
  `borrow_operating_line` (`src/farmbench/tools/registry/finance.ts:402`) and in
  the Night auto-draw path (`src/farmbench/engine/finance/lending-night.ts:125`),
  using `pledgedCollateralHeadroomCents(deriveCollateralFunds(state))`.
- **Expansion is real and once-only**: in `probe-borrowing-base.seed1.out`,
  drawing `operatingLine + 1` without a pledge was refused
  (`LOAN_LIMIT_EXCEEDED`, `collateralHeadroomCents: 0`). After one pledge,
  drawing `operatingLine + 276000` succeeded (`OK`).
- **Duplicate pledge does not stack**: a second `pledge_collateral` returned
  `alreadyPledged: true`, retained `borrowingHeadroomCents: 276000`, and the
  next 1c draw was refused with `collateralHeadroomCents: 276000`
  (`outstandingCents: 5276000`). `recordCollateralPledge` (`lender.ts:677`) is
  idempotent behind `isCollateralPledged`.
- **Stale / unknown security fails closed**: `pledge_collateral` on an
  unreceipted stored lot returns `INELIGIBLE_COLLATERAL` with
  `enablingTool: 'record_warehouse_receipt'` (`finance-credit.ts:1010`), and an
  unknown id returns `UNKNOWN_COLLATERAL` via `resolveCollateralValueCents`
  (`lender.ts:786`).
- Caller `collateralValueCents` is ignored and echoed (`ignoredArgs:
  ['collateralValueCents']`).

## What is broken or missing

- **`get_lender_status` shows a zero borrowing base after calling
  `pledge_collateral`** because `eligibleCollateralFromState` excludes pledged
  lots (`lender.ts:266`) and the headroom is read only from funds at draw time.
  See [stage-1-orientation.md](stage-1-orientation.md).
- **`pledgedCollateralHeadroomCents` derives value from persisted funds, not
  live state.** `deriveCollateralFunds` (`lender.ts:843`) rebuilds values from
  `resolveCollateralValueCents` on each call, so it does refresh, but a caller
  that writes a bogus `collateral_value:<id>` fund key through any other path
  would still be filtered by `activeApplications`; confirm no direct fund
  writer exists outside `pledge_collateral` (`grep` shows only
  `deriveCollateralFunds` and the pledge handler).
- **No stale-pledge invalidation on lot depletion.** If a pledged lot is
  consumed/sold through a path that does not settle, the `collateral_pledge:`
  marker and `collateral_value:` fund remain until `deriveCollateralFunds`
  prunes. This is mitigated by `eligibleCollateralFromState` asking
  `resolveCollateralValueCents`, but the raw fund key is still present until the
  next derive.

## Fix

- Have `get_lender_status` report
  `effectiveBorrowingBaseCents = borrowingBaseCents + collateralHeadroomCents`
  and include `collateralHeadroomCents` in `lineLimit`
  (`src/farmbench/tools/registry/finance.ts:1616-1700`).
- On any lot-consuming settlement, delete the `collateral_value:` fund key and
  keep the pledge marker so a re-pledge of a now-empty lot is rejected
  (`lender.ts:843`).

