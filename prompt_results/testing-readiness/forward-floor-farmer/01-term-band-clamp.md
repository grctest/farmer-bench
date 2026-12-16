# Path 1 - Term band clamp

Claim under test: `FORWARD_TERM_BANDS` must reject or clamp floors and basis
outside the calibrated band (`lat.md/marketing-channels.md#Forward contracts and
collections`).

## Source evidence (source-verified)

- `FORWARD_TERM_BANDS` (`src/farmbench/engine/calibrated-finance.ts:55`) is
  `{ floorBandBps: 1000, basisMaxAbsCentsPerBu: 50 }`.
- `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:411`):
  - `min_price`: `halfWidth = round(offerPrice * 1000 / 10000)`; the caller floor
    is clamped into `[max(1, offer - halfWidth), offer + halfWidth]`
    (`marketing-contracts.ts:581-588`). The stored `priceCentsPerUnit` is the
    clamped floor.
  - `basis`: `boundedBasis = min(50, max(-50, callerBasis))`
    (`marketing-contracts.ts:594-596`); the stored `basisCentsPerUnit` is the
    bounded value.
  - `forward`: price is `forwardOfferPriceCents(spot)` = spot x 1.045
    (`FORWARD_PREMIUM_BPS` 450). `hta`/`deferred_pay` store spot. The caller
    `basePriceCentsPerUnit` is validated but not used for pricing.
- The min-price signing fee is `min(premium + service, price * MIN_PRICE_FEE_BPS
  / 10_000)` with `MIN_PRICE_FEE_BPS` 150 and a 1-cent minimum; insufficient cash
  returns `INSUFFICIENT_FUNDS` before the contract is appended.
- `market-advice.ts` reuses the same band for basis advice locks
  (`basisMaxAbsCentsPerBu`), so the band is one authority for advice and
  signing.

## Observed state changes

On success: one `ForwardMarketingContract` in `state.market.contracts` with the
clamped price/basis, `status: 'open'`, and (min_price) a posted
`marketing`/`cash` fee pair. On a clamped value the result `data` carries
`ignoredArgs`.

## Rejection codes

`VALIDATION_ERROR` (non-integer/non-positive floor, missing integer basis for a
basis contract, bad window/slot/unit), `INSUFFICIENT_FUNDS`, `NO_MARKET_QUOTE`,
`CAPACITY_EXCEEDED`, `BUYER_BLACKLISTED`.

## Score effect

The contract is a hedge, not a NAV write; the min-price fee reduces cash
immediately.

## Verdict

PASS (source-verified). An extreme floor cannot become a stored payable: it is
either inside the band or overwritten by the band edge.
