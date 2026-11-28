# No inference channel

**Verdict: guarded — the prior High finding is FIXED.**

## Intent

Prompt §3.5 requires repeated sessions across days not to permit exact reconstruction; `lat.md/enterprise-economics.md#Options and negotiation` says the walk-away is seeded so an agent cannot discover it by probing.

## Prior finding (now resolved)

The earlier audit found `publicNegotiationSessions` published the **full** `offers` array, including every counterparty counter-quote. Because `src/farmbench/engine/negotiation.ts#counterQuoteForRound` computes `opening + (reservation − opening) * progress` with a catalog-derived `progress`, the reservation was recoverable as `opening + (counter_n − opening)/progress_n` (prior probe: `45139 + (53376−45139)/0.683594 ≈ 57188`, exact to the integer).

**Fix confirmed (committed-artifact):** `git show d65e9624` (2026-11-28 00:33) changed `publicNegotiationSessions` to filter offers:

```ts
const latestCounterpartyRound = session.offers.reduce(
  (latest, offer) => offer.by === 'counterparty' ? Math.max(latest, offer.round) : latest, -1);
// ...
offers: session.offers.filter(
  (offer) => offer.by === 'farmer' || offer.round === latestCounterpartyRound),
```

Only farmer offers and the **latest** counterparty counter are published; the opening quote and intermediate counters are withheld.

## Observed (runtime-probed, re-run this pass)

Session with counters at rounds 1/3/5 and one farmer offer → published `['farmer:2','counterparty:5']`; serialized JSON does not contain the opening `45139`. Without the opening and the historical series, the line-fit / asymptote reconstruction used by the prior finding has no second point and cannot solve for the reservation.

## Classification

**Guarded (FIXED).** Residual: `agreedPriceCents` is published when a session is agreed; it derives from accepted offers, not the hidden bound, so it does not restore the channel. No remaining exact-reconstruction path was found on the agent-visible surface.
