# Stage 3 - Borrowing base

Question: does `collateralAdvanceCents` expand the available credit once per pledge, and does
a duplicated or stale pledge fail closed?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Borrowing base | `borrowingBaseFromState` | `collateralAdvanceCents(eligibleCollateralFromState(state))` | `src/farmbench/engine/lender.ts:308` |
| Advance rate | `collateralAdvanceCents` | `eligible x ADVANCE_RATE_PCT` | `src/farmbench/engine/lender.ts:333` |
| Eligible input | `eligibleCollateralFromState` | iterates inventory lots, **not** pledges | `src/farmbench/engine/lender.ts:233` |
| Duplicate pledge | `recordCollateralPledge` | idempotent marker | `src/farmbench/engine/lender.ts:640` |
| Stale pledge | `deriveCollateralFunds` | skips released ids; drops value when the asset no longer resolves | `src/farmbench/engine/lender.ts:746` |
| Pledge headroom | `pledge_collateral` result | `pledgedCollateralHeadroomCents` / `pledgedCollateralValueCents` | `src/farmbench/tools/registry/finance-credit.ts:819` |

## What works

- A duplicated pledge cannot double-count: `recordCollateralPledge` is idempotent and the borrowing
  base is recomputed from lots, not from the pledge list.
- A stale pledge fails closed: `deriveCollateralFunds` skips released ids and removes value keys
  for assets that no longer resolve, and a sold lot no longer appears in inventory.

## What is broken or missing

- **Pledging does not expand credit.** `eligibleCollateralFromState` counts every lot with a
  warehouse receipt regardless of pledge status (`lender.ts:237-242`), and
  `borrowingBaseFromState` is receipt-driven. Once the receipt exists, adding a pledge changes no
  limit; the pledge is a lien memo plus a headroom readout, not a credit event.
- The pledge result advertises `borrowingHeadroomCents`, which can mislead an agent into thinking
  the pledge created the headroom.

## Fixes

- Decide the authority: either require a pledge for receipted grain to enter the borrowing base
  (and release it on lien release), or report the pledge as a lien record only and stop
  advertising pledge-created headroom.
- Add invariants: no lot contributes twice, and released collateral contributes zero.
