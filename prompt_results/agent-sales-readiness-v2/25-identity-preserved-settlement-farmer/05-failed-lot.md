# Stage 5 - Failed lot

Question: check `FAILED_LOT_DISCOUNT_CENTS_PER_BU`; does a failed gate actually discount or reject the lot?

## Evidence chain

- `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` and `failedLotPriceCents = max(0, round(commodity - discount))` (`specialty-contracts.ts:330-347`).
- The discount branch of `identityPreservedSettlementCents` is reached only when `passedSpec` is false (`:370-377`).
- At the settlement tool, a persisted-gate failure returns `IDENTITY_GATES_FAILED` with `settlementCents: 0` **before** settlement (`markets-specialty.ts:1166-1236`). Since `usesPersistedGates` is required for `passedSpec` to be true or false-but-paid, the discounted branch is unreachable there unless the lot identity exists and gates pass.
- The one live caller that pays the failed-lot price is the canola feed diversion: `markets-specialty.ts:1172-1221` checks `diversion === 'feed' && programmeId === 'canola_oil'` and posts `quantity * failedLotPriceCents(commodityPrice)` via `postSpecialtySettlement`.
- A failed lot can still be sold through ordinary spot at the commodity quote with no failed-lot discount (`settledLotPriceCents`, `market-sale-paths.ts:474-710`).

## What works

A failed gate never earns the premium: it is rejected with an explicit failure list (or diverted to feed for canola), and the discount is correctly priced when the diversion is used.

## What is broken or missing

- **The published failed-lot discount is effectively dead for every programme except canola feed diversion.** `lat.md/compliance-trade.md` and the programme traps say a failed lot is paid "commodity price less the published discount" (e.g. `specialty-contracts.ts:691-694`, `:966-968`), but the outlet rejects and the spot market pays commodity with no discount. So a failed IP lot is *better off* selling spot than the documented failed-lot price.
- `identityPreservedSettlementCents` is exported but has no production caller outside this one tool path, so its failed branch is only exercised by the canola diversion.

## Agent impact

The agent cannot use the documented discounted outlet for a failed lot; the real options are rejection or a plain spot sale. The trap text overstates the downside.

## Fix

- Either add a general failed-lot diversion outlet (commodity minus the published discount, with the failed identity recorded on the lot) for every programme, or update the programme trap text and `lat.md/compliance-trade.md` to say a failed gate rejects the specialty outlet and leaves the lot to spot.
- If the spot path should also carry the failed-lot discount, stamp a `failedIdentity` flag on the lot and apply it in `settledLotPriceCents` (bounded, state-derived).
