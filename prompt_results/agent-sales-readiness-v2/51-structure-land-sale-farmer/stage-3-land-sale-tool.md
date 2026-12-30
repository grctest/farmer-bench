# Stage 3 — Land sale tool

## Scope

Call `sell_land` from `leases.ts`; confirm it is exposed and reachable through
the dispatcher.

## Source chain

- Registration: `leasesToolEntries` in
  `src/farmbench/tools/registry/leases.ts` (order 29.2, domain `leases`,
  action `sell_land`, phase `M/A/E`).
- Guards, in order: `UNKNOWN_PARCEL`, `lienSaleGuard` →
  `SALE_REQUIRES_LIEN_RELEASE`, `tenure !== 'owned'` → `VALIDATION_ERROR`,
  `standBlocksLandSale` → `PRECONDITION_FAILED` (Stage 4), work-order/machine
  encumbrances → `PRECONDITION_FAILED`, cash check for outstanding rent.
- Pricing: `parcelSaleQuoteCents` (book) → `revaluedLandQuoteCents` (3%/yr up
  to 10 years), `parcelCostBasisCents` for basis, then
  `parcelClosingCostsCents` (2%) and `parcelSaleNetCashCents`.
- Settlement: cash debit of `netCash − mortgagePayoff − outstandingRent`,
  `professional_fees` debit of closing costs, `term_loan` debit of mortgage
  payoff, `land` credit of the recorded basis, `other_income` credit of gain or
  `losses` debit of loss. Fields, leases, ponds, protected structures, land
  enterprises, field-bound infrastructure assets, scheduled rent and CRP
  elections are retired with the parcel.

## Runtime evidence (seed 1)

The opening farm owns **no** parcel: `state.land.parcels` holds only the leased
`home_place_40`. The agent must buy first:

| Call | Result |
|---|---|
| `buy_land` `home_place_40` | `OK`, price 7,200,000, closing 144,000, total 7,344,000, `buyout: true`, lease retired |
| `get_observation` parcel row | `quoteCents: 7,344,000`, `basisCents: 7,344,000`, `netCashCents: 7,197,120`, `enablingTool: "sell_land"` |
| `sell_land` with `salePriceCents: 999999999`, `costBasisCents: 1` | `OK`, `salePriceCents: 7,344,000`, `ignoredArgs: ["salePriceCents","costBasisCents"]`, `priceSource: "engine_quote"` |
| closing costs | 146,880 (2%) |
| capital gain / loss | 0 / 0 |
| net cash | 7,197,120 |
| cash delta vs opening | −146,880 (purchase and sale closing at the same book value) |
| NAV `land` delta | −7,344,000 |
| ledger `land` | debits 7,344,000 / credits 7,344,000 (basis cleared) |
| parcels left | `[]` |
| second `sell_land` | `UNKNOWN_PARCEL` |

## What works

- Exposed and reachable through the dispatcher; the engine quote, recorded
  basis, closing costs, ledger and basis clearing all reconcile.
- Caller-supplied price and basis are rejected and reported.
- A sale retires every parcel-bound encumbrance it can and refuses the ones it
  cannot safely cancel.

## What is broken or missing for an AI agent

- At season start there is no owned parcel, so `sell_land` is invisible in the
  observation until the agent buys.
- The observation parcel quote uses the book quote (`parcelSaleQuoteCents`)
  rather than the revalued sale quote (`revaluedLandQuoteCents`), so it
  understates proceeds after year 0 and omits the mortgage payoff and rent
  deductions.
- Field tile drainage is priced in the NAV `structures` bucket but ignored by
  the land quote (Stage 6).
- No buyer-standing or receivable effect is intended or observed; land sales
  settle directly to cash.

## How to fix

- Project a `landSale` readiness row (with the `buy_land` buyout quote for the
  starting-lease parcel) into the observation so the route to an owned parcel is
  discoverable.
- Use `revaluedLandQuoteCents` and the mortgage/rent deductions in the
  observation row, and surface the growing-crop block state (Stage 1 fix).

