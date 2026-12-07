# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Verified (source-verified)

- Reservation is hidden from public sessions: `advanced-systems-negotiation.ts:8-32`.
- Caller economics ignored at the tool boundary: `advanced-systems.ts:411-425, 494-501, 585-662`.
- Session expiry sweep wired at Night: `financial-lifecycle.ts:18,211`.
- Negotiated sale and lease each settle once: `advanced-systems.ts:594-667`, `leases.ts:500-648`.
- Relationship factor frozen at open: `negotiation.ts:301-333,451` (F108-01).

## Not verified

- No dispatcher run, no price-vs-posted-bid measurement, no 365-day economic outcome.
- Relationship update behavior cannot be runtime-observed because it does not exist (F108-01).

## Queries used

- `rg "negotiationRelationshipFactor|relationshipScore|seededReservationPriceCents|submitNegotiationOffer|publicNegotiationSessions|expireNegotiationSessions" src/farmbench`
- `rg "session|negotiat" src/farmbench/tools/registry/leases.ts`

## Evidence summary

| Claim | Evidence |
|---|---|
| Reservation redaction | source-verified `advanced-systems-negotiation.ts` |
| Bounded counterquotes | source-verified `negotiation.ts:256-276` |
| Relationship not updated across rounds | source-verified `negotiation.ts:366-470` |
| Expiry enforced at Night | source-verified `financial-lifecycle.ts:211` |
