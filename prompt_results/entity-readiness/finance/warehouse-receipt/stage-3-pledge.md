# Stage 3 - Pledge

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Trace

Tool `pledge_collateral` (`registry/finance-credit.ts`, order 21.8, M/A/E; alias
`record_collateral_pledge` forwards to the same handler) ->
`lender.ts#recordCollateralPledge` (idempotent: returns a copy unchanged when the marker
exists) -> `deriveCollateralFunds` rebuilds `collateral_value:<id>` for every active pledge
and drops released ones -> `pledgedCollateralHeadroomCents` / `pledgedCollateralValueCents`
report headroom. The tool returns `alreadyPledged` and never adds a second marker.

## Fail-closed cases

- Un-receipted stored lot: `INELIGIBLE_COLLATERAL` with `enablingTool: record_warehouse_receipt`.
- Unresolvable asset: `UNKNOWN_COLLATERAL`.
- Caller value: ignored/echoed.
- Duplicate: idempotent, and the funds map is rebuilt rather than summed, so a duplicate can
  never double the borrowing base.

## Stale pledge

If the underlying lot is sold or otherwise consumed, `resolveCollateralValueCents` returns
null, so `deriveCollateralFunds` stops counting it; the marker remains but carries no value.
The marker can still block a reused id through `lienSaleGuard`, but inventory ids are not
reused.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Idempotent marker | `lender.ts#recordCollateralPledge` | source-verified |
| No double borrowing-base credit | `#deriveCollateralFunds` (rebuild) | source-verified |
| Alias shares the handler | `finance-credit.ts#creditAliasInvoke` | source-verified |

## Verdict

Fully functional.
