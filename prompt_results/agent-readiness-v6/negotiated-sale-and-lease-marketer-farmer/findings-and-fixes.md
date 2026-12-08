# Findings and fixes

Ranked. Runtime was not re-probed.

## F108-01 — Medium — Relationship factor is frozen at session open; conceded rounds never update it

- Severity: Medium (partial mechanic / hidden state).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/negotiation.ts#createNegotiationSession` (`:301-333`) and `#submitNegotiationOffer` (`:366-470`); persisted fields in `src/farmbench/engine/state/advanced-systems-state.ts:83`.
- Why: `relationshipScore`/`relationshipFactor` are computed once when the session opens from standing. Every later round (`make_negotiation_offer`) computes counterquotes from the same frozen score (`negotiation.ts:451`); nothing writes back a concession or relationship change. The advertised "remembers a concession across rounds" behavior does not exist beyond the static `per_round_concession_pct` interpolation.
- Exact fix: In `submitNegotiationOffer`, after a `COUNTERED` round, apply a small bounded concession increment (e.g. +2 per conceded round, clamped 0-100) to `session.relationshipScore` and recompute `relationshipFactor` with `negotiationRelationshipFactor(profile, score)`, persisting both on the returned session. Keep it seed/state-derived, never caller-supplied.
- Positive regression: two sessions with identical seed/fair price, one fed two extra conceded rounds → the second's next counterquote differs from the first, reflecting the updated factor.
- Negative regression: a session with no offers keeps its open-time score/factor unchanged.
- Re-verified: `negotiation.ts:301-333` seeds score/factor at open; `submitNegotiationOffer` only reads `session.relationshipScore` (`:408`, `:451`) and never writes it; the only other writers are `reopenNegotiationSession` (`:517-547`). Source-verified. Fix assessment: valid as written - the invariant bounds `relationshipScore` 0..100 (`invariants-advanced-systems.ts:478-479`) and the fix stays seed/state-derived; it also carries into a reopen, which is consistent.

## F108-02 — Low — `submitNegotiationOffer` still prefers a caller `fairPriceCents` over the persisted base

- Severity: Low (internal trust boundary; the public registry already passes the persisted value).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/negotiation.ts:396-399`.
- Why: When `input.fairPriceCents` is finite and positive, the engine uses it for counterquote interpolation instead of `persisted.fairPriceCents`. The registry call at `src/farmbench/tools/registry/advanced-systems.ts:500-515` passes the persisted value, so the public path is safe, but any direct engine caller could shift counterquotes by supplying a different base.
- Exact fix: Always use `persisted.fairPriceCents` (falling back to the last counter) inside the engine and delete the caller override from `NegotiationRoundInput`.
- Positive regression: calling `submitNegotiationOffer` directly with a 10x `fairPriceCents` yields the same counterquote as with the persisted value.
- Negative regression: a session lacking a persisted fair price still falls back to the last counter price.
- Re-verified: `negotiation.ts:396-399`; registry derives the base from `persisted.fairPriceCents ?? lastCounter?.priceCents` (`advanced-systems.ts:500-501`) and echoes `ignoredArgs` (`:537-541`). Source-verified; matches synthesis verification-log row 10. Fix assessment: valid as written.

## New findings (enhancement pass)

## NEW-01 (Medium) - negotiated settlement trusts caller lot and quantity over the session

- **Severity:** Medium (caller trust at a settlement boundary; bounded by the engine-mark band).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` (`:601-620`); `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` (`:421-424`), `#negotiationAgreedPriceCents` (`:487-491`).
- **Why:** The unit price is session-bound, but the lot and quantity are not: `lotId = stringArg(input,'lotId') || session.subjectId` prefers a caller lot over the negotiated subject, and when the accepted offer carries no quantity the handler sells `numberArg(input,'quantity', lot.quantity)` - up to the whole lot. Acceptance compares price alone (`negotiation.ts:421-424`), so a session accepted for one unit at a high unit price can settle an arbitrary larger quantity of any lot whose mark passes the 0.5x-2x band check (`advanced-systems.ts:621-636`).
- **Exact fix:** bind settlement to the session: require `lotId === session.subjectId` when a subject is set, and require `acceptedOffer.quantity` (or cap the settlement quantity at it) instead of a caller quantity.
- **Positive regression:** a session opened on lot A with a 1-unit offer settles at most 1 unit of lot A; settling lot B or 100 units returns a specific rejection.
- **Negative regression:** a session opened without a subject still settles a caller-named lot, and a session whose offer named the full lot quantity settles it fully.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F108-01 | Confirmed (Medium) - no write to `relationshipScore` after open |
| F108-02 | Confirmed (Low) - `negotiation.ts:396-399` |
| NEW-01 | New (Medium) - settlement trusts caller lot/quantity |

Counts: confirmed 2 / corrected 0 / invalidated 0 / new 1. No fix collides with another report: the F108-01 fix touches only the session's relationship fields, and NEW-01 stays inside `settle_negotiated_sale`.
