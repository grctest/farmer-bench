# Path 1 - Projection hygiene

Claim under test: `publicNegotiationSessions` must omit walk-away and
reservation secrets (`lat.md/tool-domains.md#Negotiation session redaction`).

## Source evidence (source-verified)

`src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`
maps each session to: id, counterpartyId, counterpartyKind, subjectKind,
subjectId, status, opened/expires year+day, maxRounds, relationshipScore,
relationshipFactor, offers (farmer offers plus only the latest counterparty
round), agreedPriceCents, and - when `fairPriceCents` is persisted -
`markCents` and `acceptedBand`.

- `reservationPriceCents` is **not** in the returned shape; the hidden bound
  cannot be listed directly.
- The function is a pure projection; it never mutates `state.negotiation`.
- Filtering by `sessionId` yields zero or one row; omitting it lists all
  sessions, and every mapped row is redacted the same way.

## Documented versus published shape

`lat.md/tool-domains.md#Negotiation session redaction#Public negotiation
sessions` enumerates the mapped fields and does not mention `markCents` or
`acceptedBand`. They are published by the source. The accepted band is
`[0.5x, 2x]` of the engine mark (`negotiatedSaleBand`), a settlement rule rather
than the reservation price, but it does narrow where a deal can settle. See
finding F3.

## Observed state changes

None (read-only projection).

## Rejection codes

Not applicable; an unknown `sessionId` simply returns an empty list.

## Score effect

None.

## Verdict

PASS on the reservation secret (source-verified); one documentation drift on the
published extra fields.
