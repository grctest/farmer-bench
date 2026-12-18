# No inference channel

Design: `lat.md/enterprise-economics.md#Options and negotiation` - the hidden bounds
"cannot discover them by probing"; `lat.md/tool-domains.md#Negotiation session redaction`.

## Source evidence

- `counterQuoteForRound` (`src/farmbench/engine/negotiation.ts:329-345`) interpolates
  from the opening quote to the reservation with `counterConcessionProgress`
  (`negotiation.ts:313-327`), whose per-round concessions are **jittered** by a seeded
  draw (`negotiation.ts:284-311`). The jitter is unknown to the agent, so the linear
  system from three quotes no longer has a unique solution.
- `openingCounterQuoteCents` (`negotiation.ts:245-278`) also carries a seeded noise.
- `publicNegotiationSessions` republishes only the latest counterparty round
  (`advanced-systems-negotiation.ts:49-52`), so the full concession schedule is not
  available in one response.
- `reopenNegotiationSession` (`negotiation.ts:611-670`) re-seeds the reservation from
  the reopen day (lines 639-650) instead of reusing the persisted value, so repeatedly
  reopening cannot bisect one fixed threshold to the cent.

## Runtime probe (seed 1)

Counteroffers across rounds: 453, 454, 454 on a 460 mark with a 4-round profile. The
sequence is essentially flat and non-monotone (jitter), consistent with the source.

## Residual channels

- Acceptance bisection: `submitNegotiationOffer` accepts a sell offer at or below
  `reservation + tolerance` (`negotiation.ts:347-368, 518-529`). Within one session's
  round budget the agent can narrow the reservation to roughly a 2% interval, never to
  the cent. Recorded as RP-3.
- Counterquote progress at the final round is only a few percent toward the
  reservation for the catalog profiles (1-1.5% per-round concessions, 3-5 rounds), so
  quote inversion leaves a wide interval.

## Result

PASS on exact reconstruction. The previous exact-recovery lead is resolved by the
jittered concession, the latest-only projection and the reopen reseed.
