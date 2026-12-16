# Path 3 - Band enforcement

Claim under test: `negotiatedSalePriceWithinBand` must accept only the
documented multiple range (`lat.md/enterprise-economics.md#Options and
negotiation`, `lat.md/error-model.md#Tool result codes`).

## Source evidence (source-verified)

- `negotiatedSaleBand(markCents)` publishes `{ minCents: ceil(0.5x mark),
  maxCents: ceil(2x mark), minMultiple: 0.5, maxMultiple: 2 }`
  (`src/farmbench/engine/negotiation.ts:147` neighbourhood;
  `NEGOTIATED_SALE_MIN/MAX_PRICE_MULTIPLE`).
- `negotiatedSalePriceWithinBand` rejects a non-safe-integer or non-positive
  price, and otherwise requires `minCents <= price <= maxCents`.
- `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:700`)
  applies the band against the engine market mark (or lot unit value) for the
  settled subject lot. A mismatch returns `VALIDATION_ERROR` with
  `reason: 'agreed price is outside the published engine-mark band'` and
  `enablingTool: 'reopen_negotiation'`, and **resets the session to
  `refused`** so it is not stranded as an un-reopenable accepted session.
- Offers at 0.1x/10x the mark are not themselves rejected by the offer tool;
  the counterparty will refuse or counter them (`submitNegotiationOffer`
  compares against the reservation). The band rejection happens at settlement.

## Observed state changes

On out-of-band settlement: session status `refused` with `note: 'out_of_band'`;
no cash or inventory moves. On in-band settlement: cash and inventory settle
and the session closes.

## Rejection codes

`VALIDATION_ERROR` (band), `INVENTORY_SHORT`, `UNKNOWN_SESSION`,
`UNKNOWN_PROFILE`, plus session codes `INVALID`, `REFUSED`, `EXPIRED`,
`COUNTERED`, `ACCEPTED`.

## Score effect

Cash in at the agreed price; an out-of-band deal cannot settle.

## Verdict

PASS (source-verified). The 0.1x/10x offers cannot become payables.
