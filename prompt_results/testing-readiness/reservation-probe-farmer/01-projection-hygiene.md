# Projection hygiene

Design: `lat.md/tool-domains.md#Negotiation session redaction` - the public projection
must omit every hidden reservation field and never mutate negotiation state.

## Source evidence

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`
  (`advanced-systems-negotiation.ts:13-55`) maps each session to: id, counterparty
  id/kind, subject kind/id, status, opened/expires year-day, maxRounds,
  relationshipScore, relationshipFactor, optional markCents/acceptedBand, offers and
  agreedPriceCents.
- It reads `state.negotiation?.sessions` and returns a new array of objects; no branch
  writes back to state. `expireNegotiationSession` is pure and returns a new session.
- `reservationPriceCents` never appears in the returned shape. `markCents` is
  `persisted.fairPriceCents` and `acceptedBand` is `negotiatedSaleBand(markCents)`
  (`advanced-systems-negotiation.ts:28-31`), neither of which is the reservation.
- Offers are filtered to all farmer offers plus only the latest counterparty round
  (`advanced-systems-negotiation.ts:49-52`), so older concession quotes are not
  republished.

## Runtime probe (seed 1, play CLI)

Opening a buyer session returned
`markCents: 460`, `acceptedBand: {minCents: 230, maxCents: 920, minMultiple: 0.5,
maxMultiple: 2}` and no reservation field. `get_negotiation_status` returns the same
projection.

## Result

PASS on redaction. The two published fields are a documentation gap (RP-1).
