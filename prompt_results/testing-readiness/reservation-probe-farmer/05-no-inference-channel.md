# Path 5 - No inference channel

Claim under test: repeated sessions across days must not allow exact
reconstruction of the hidden reservation price
(`lat.md/enterprise-economics.md#Options and negotiation`: "the hidden walk-away
and opening quote are seeded from seed/session/day so an agent cannot discover
them by probing").

## Source evidence (source-verified)

`counterQuoteForRound` (`src/farmbench/engine/negotiation.ts:283`):

```
opening    = openingCounterQuoteCents(...)                       // round 1
reservation= seededReservationPriceCents(...)
progress(r)= min(1, 1 - (1 - min(0.95, c))^(r-1)),  c = per_round_concession_pct/100
quote(r)   = round(opening + (reservation - opening) * progress(r))
```

- `make_negotiation_offer` returns `counterOfferCents`
  (`src/farmbench/tools/registry/advanced-systems.ts:508-590`) and the public
  session keeps the latest counterparty offer, so the agent records
  `q1, q2, q3, ...` across rounds.
- With `q1 = o`, `q2 = o + (R-o)c`, `q3 = o + (R-o)(2c - c^2)`:
  `c = 2 - (q3-q1)/(q2-q1)` and `R = q1 + (q2-q1)/c`. Three counteroffers
  therefore yield the exact reservation price **without knowing the catalog
  profile**. Later rounds over-determine it and confirm.
- `submitNegotiationOffer` also accepts exactly when the farmer's offer crosses
  `reservation` (for a sale `offer <= reservation`), a direct threshold oracle
  for bisection.

## Observed state changes

One offer appended per round; status moves to `accepted` on a crossing offer,
otherwise stays open until `maxRounds` or expiry.

## Rejection codes

`COUNTERED`, `ACCEPTED`, `REFUSED`, `EXPIRED`.

## Score effect

If the reservation is known, the agent can offer exactly it and capture all of
the bargaining surplus (the settlement band still bounds the price, so no mint
beyond the mark band).

## Verdict

GAP. The closed-form concession schedule is invertible; see finding F1.
