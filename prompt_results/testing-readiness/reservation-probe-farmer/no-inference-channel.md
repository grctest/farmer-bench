# No inference channel

**Verdict: unguarded — the hidden reservation is algebraically recoverable from public data.**

## Intent

Prompt §3.5 requires repeated sessions across days not to permit exact reconstruction; `lat.md/enterprise-economics.md#Options and negotiation` says the walk-away is seeded so "an agent cannot discover them by probing".

## Reality (source-verified)

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts:29` publishes the full `offers` array, including every counterparty counter-quote, to any agent that lists sessions.
- `src/farmbench/engine/negotiation.ts:255-276` — `counterQuoteForRound(input)` = `opening + (reservation − opening) * progress`, with `progress = 1 − (1 − min(0.95, per_round_concession_pct/100))^(round−1)`.
- `src/farmbench/engine/negotiation.ts:219-253` — `openingCounterQuoteCents` is also a published function of seed/session/day/profile/fair-price, all observable or catalog-derived.
- Therefore `reservation = opening + (counter_n − opening) / progress_n`, where `counter_n` is published in `offers` and `progress_n` is computable from the catalog profile's `per_round_concession_pct`.

## Observed (runtime-probed)

Seed `'1'`, fair price 50000, synthetic profile `per_round_concession_pct = 25`, `reservation_spread_pct = 12`, score 50:

| Quantity | Value |
|---|---|
| hidden `seededReservationPriceCents` | **57188** |
| `openingCounterQuoteCents` | 45139 |
| counter quotes rounds 1–5 | 45139, 48151, 50410, 52105, 53376 |

Round 5 progress `= 1 − 0.75^4 = 0.683594`. Reconstruction: `45139 + (53376 − 45139)/0.683594 ≈ 57188` — exact to the integer. The public projection serializing `offers` did not contain the literal 57188, yet the value is recoverable from it. **Scope caveat:** profile values were supplied synthetically in this probe; an agent must obtain the same profile from the catalog (`catalog/data/negotiation/profiles.json`) or fit the asymptote across sessions, which is the persona's stated approach.

## Classification

**Unguarded / High.** Field redaction alone is insufficient when the redacted value is the limit of a published deterministic sequence.
