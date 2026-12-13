# Stage 6 - Hard band

Does `negotiatedSalePriceWithinBand` reject an out-of-band or caller-supplied
price?

## What works

- `negotiatedSalePriceWithinBand` (`src/farmbench/engine/negotiation.ts:116-127`)
  requires a positive mark and a positive safe-integer price inside
  `[floor(0.5*mark), ceil(2*mark)]`
  (`NEGOTIATED_SALE_MIN/MAX_PRICE_MULTIPLE`, `:110-113`).
- `settle_negotiated_sale` calls it with the engine mark before any sale posts
  (`src/farmbench/tools/registry/advanced-systems.ts:689-720`) and refuses
  `VALIDATION_ERROR` with `marketMarkCents`, `agreedPriceCents`,
  `enablingTool: reopen_negotiation`; it also flips the session to `refused`
  with note `out_of_band` so it can be reopened (`:697-715`).
- The caller `priceCents` never reaches the band check - only the agreed price
  does (`:614`), so a caller cannot force a price.

## What is broken or missing

- **The band is 0.5x-2.0x, not a negotiated band.** It is a wide anti-mint guard,
  not the "hard band" around the negotiated price; it does not check the agreed
  price against the reservation or the last counter.
- **An ACCEPTED session can be unsettleable.** A farmer offer below 0.5x the
  mark is accepted by the engine (for a sale, any low offer is accepted) and then
  rejected at settlement; the only recovery is `reopen_negotiation`, which
  discards the accepted deal (`advanced-systems.ts:697-715`).
- **The mark can be zero for unlisted subjects**, making the band reject every
  price:
  `markCents = marketPrice(...) || lot.valueCents / lot.quantity`
  (`advanced-systems.ts:684-688`); if both are zero the sale is impossible.
- **The mark is per unit, but `lot.valueCents/quantity` can be a cost basis**,
  not a market quote, so the band's anchor can be far from the negotiation fair
  price (which used a catalog mark).
- **No band is shown to the agent** before settlement.

## How to fix

1. Apply the band at acceptance and expose `markCents` plus the allowed range in
   the offer response.
2. Use the same fair-price base the session used (persisted on the session) as
   the band anchor.
3. Refuse to open a session whose subject has no positive engine mark.
