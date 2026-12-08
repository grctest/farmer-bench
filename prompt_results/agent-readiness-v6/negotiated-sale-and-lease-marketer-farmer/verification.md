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

## Enhancement pass

Re-verified against current source (seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed**):

- F108-01 confirmed: `relationshipScore`/`relationshipFactor` are written only by `createNegotiationSession` (`negotiation.ts:301-333`) and `reopenNegotiationSession` (`:517-547`); rounds read the frozen score (`:408`, `:451`).
- F108-02 confirmed: caller `fairPriceCents` still wins inside the engine (`negotiation.ts:396-399`); the registry passes the persisted value and echoes `ignoredArgs` (`advanced-systems.ts:500-501,537-541`).
- Session redaction confirmed: `publicNegotiationSessions` omits `reservationPriceCents` (`advanced-systems-negotiation.ts:8-43`).
- Expiry confirmed: `expireNegotiationSessions` imported at `financial-lifecycle.ts:18` and called at `:211`; `reopen_negotiation` registered at `leases.ts:650`.
- Lease settlement confirmed: `settle_negotiated_lease` `leases.ts:500-648` (session subject parcel `:552`, rent clamp `:568-569`, settled note `:632-639`).
- NEW-01: settlement takes `lotId` from the caller before `session.subjectId` and a caller quantity when the offer had none (`advanced-systems.ts:601-620`).

What could not be re-verified: counterquote behaviour and negotiated-price advantage over a 365-day run - no dispatcher probe authorized.

Queries used (grep/read only): `relationshipScore|relationshipFactor`; `fairPriceCents` in `negotiation.ts` and `advanced-systems.ts`; `expireNegotiationSessions`; `settle_negotiated_sale|settle_negotiated_lease`.

Evidence classes: 2 original findings confirmed, 1 new finding, all source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical used as proof.
