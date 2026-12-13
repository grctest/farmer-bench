# Stage: repeated probes and inference

Information path: repeating sessions and offers must not let an agent
reconstruct the hidden reservation exactly.

Docs: `lat.md/enterprise-economics.md#Options and negotiation`,
`lat.md/tool-domains.md#Negotiation session redaction`.

## What the agent can observe

- Accept/reject oracle: `submitNegotiationOffer` accepts a sale offer when
  `offer <= reservation` (and a purchase offer when `offer >= reservation`)
  (`negotiation.ts:422-425`), returned as `ACCEPTED` / `COUNTERED` / `REFUSED`.
- Counteroffers: `counterQuoteForRound` (`negotiation.ts:256-276`) returns
  `opening + (reservation - opening) * progress`, where
  `progress = 1 - (1 - min(0.95, per_round_concession_pct/100))^(round-1)`.
  The last counterparty counter is republished by `publicNegotiationSessions`.

## Why exact reconstruction does not work from the counter schedule

For every shipped profile (`catalog/data/negotiation/profiles.json`) the
per-round concession is 0.5-1.5%, so `q >= 0.985` and the first three
counteroffers sit at `progress` 1.5% / 3.0% / 4.4% of the opening-to-reservation
gap. With a gap of roughly 60 cents on a 500-cent mark, consecutive counters
differ by well under one cent and are rounded to whole cents. The geometric
ratio that would recover `q`, and then the reservation, is destroyed by
rounding; the relationship-score drift (+2 per conceded round) is also
sub-cent. A least-squares fit therefore has a very wide reservation interval,
not an exact solution.

## Reopen gap

`reopen_negotiation` (`tools/registry/leases.ts:698-780`) is a real
M/A/E tool. `reopenNegotiationSession` (`negotiation.ts:506-565`) re-derives the
reservation with `openedDay: day` (the reopen day). Its comment says this stops
"a caller bisect[ing] the reservation to the cent", but on a **same-day**
reopen the draw coordinate `(seed, 'negotiation', openedDay, sessionId:reservation)`
is unchanged, so the identical hidden threshold returns while `offers` is
cleared.

Practical impact: with 13 interactive rounds per day (5/4/4) and 4 offers per
session, an agent gets roughly ten reject-able offers against one threshold per
day. Rejections give strict upper bounds, and a premature acceptance ends the
session irreversibly (accepted sessions cannot reopen), so a safe binary search
cannot run to the cent. The channel narrows the threshold to a few cents at
best and does not reconstruct it exactly. The mitigation's stated intent still
does not hold within one day, so it is recorded as F-34-1 (Low).

Runtime: not re-probed.
