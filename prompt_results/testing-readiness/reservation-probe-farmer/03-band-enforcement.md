# Band enforcement

Design: `lat.md/enterprise-economics.md#Options and negotiation` - `negotiatedSaleBand`
accepts only 0.5x-2x the engine mark; `lat.md/error-model.md#Tool result codes` - stable
codes for refusals.

## Source evidence

- `negotiatedSaleBand` (`src/farmbench/engine/negotiation.ts:131-144`): min
  `floor(mark*0.5)`, max `ceil(mark*2)`; a non-positive mark publishes `null`.
- `negotiatedSalePriceWithinBand` (`negotiation.ts:147-155`): rejects non-positive or
  non-safe-integer prices and otherwise requires `min <= price <= max`.
- `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:606-830`)
  resolves the accepted offer from the session (`negotiationAcceptedOffer` /
  `negotiationAgreedPriceCents`, `negotiation.ts:590-609`), ignores caller `priceCents`
  (echoed), checks the band at lines 740-765 and returns the session to `refused` with
  `enablingTool: reopen_negotiation` on failure. It also refuses unit mismatch, lot
  substitution and unknown lots before posting.
- Round codes are in `tool-codes.ts` (`COUNTERED`, `ACCEPTED`, `REFUSED`, `EXPIRED`,
  `UNKNOWN_SESSION`, `UNKNOWN_PROFILE` at lines 483-531 and 444-449).

## Runtime probe (seed 1)

A 4-round buyer session: offers 600/590/580/570 produced `COUNTERED` three times and
`REFUSED` on the last round (`maxRounds: 4`). Caller `fairPriceCents` on an offer was
echoed in `ignoredArgs`.

## Result

PASS. The settlement price is the persisted agreed price and the band is enforced
before any sale posts.
