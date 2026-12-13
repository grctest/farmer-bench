# Stage 2 - Opening and eligibility

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Tools

- `record_warehouse_receipt` (finance-credit.ts, order 21.93, M/A/E): files
  `warehouse_receipt:<lotId>` for an existing inventory lot; idempotent (`alreadyFiled`).
- `pledge_collateral` (order 21.8, M/A/E) and alias `record_collateral_pledge` (21.95): the
  alias forwards to the same handler object (`creditAliasInvoke`).
- `pay_off_lien` (21.92): pays the operating-line principal and posts `lender_payoff:<id>`.
- `release_lien` (21.9) and alias `record_lien_release` (21.97): requires pledge + payoff,
  posts `lien_release:<id>`.

## Eligibility gates on pledge

1. `collateralId` must be non-empty.
2. A stored-lot id must carry a live warehouse receipt, else `INELIGIBLE_COLLATERAL` with
   `enablingTool: record_warehouse_receipt`.
3. `resolveCollateralValueCents` must resolve a real machine/structure/lot with a positive
   value, else `UNKNOWN_COLLATERAL`.
4. A refused/contaminated lot resolves to null (collateral-outlet decision).
5. Pledging is idempotent; `collateralValueCents` caller keys are ignored and echoed.

A rejected pledge writes no marker and posts nothing.

## Cash

Pledging itself charges no cash. `pay_off_lien` charges the operating-loan principal once
(`INSUFFICIENT_FUNDS` with shortfall before posting) and writes the payoff marker. A zero
payoff still writes the marker when the loan is already paid.

## Unique id

Collateral identity is the asset id (machine/structure/lot id), which is unique in its own
collection; the marker key is deterministic. Pledge markers are idempotent.

## Finding

`recordWarehouseReceipt` checks only that the lot exists, not that it is stored (a lot may
have no `storageStructureId`), so a receipt can be filed for unstored inventory
(LIEN-08, Medium).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Eligibility gates are pre-posting | `finance-credit.ts` `pledge_collateral` | source-verified |
| Aliases share the handler | `#creditAliasInvoke` | source-verified |
| Payoff is cash-gated | `pay_off_lien` | source-verified |
| Receipt does not require storage | `lender.ts#recordWarehouseReceipt` | source-verified |

## Verdict

Partially functional: the pledge/payoff/release opening path is gated and idempotent, but the
warehouse-receipt precondition is weaker than its advertised purpose.
