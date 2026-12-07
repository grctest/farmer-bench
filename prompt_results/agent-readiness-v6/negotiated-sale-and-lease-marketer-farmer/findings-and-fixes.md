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

## F108-02 — Low — `submitNegotiationOffer` still prefers a caller `fairPriceCents` over the persisted base

- Severity: Low (internal trust boundary; the public registry already passes the persisted value).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/negotiation.ts:396-399`.
- Why: When `input.fairPriceCents` is finite and positive, the engine uses it for counterquote interpolation instead of `persisted.fairPriceCents`. The registry call at `src/farmbench/tools/registry/advanced-systems.ts:500-515` passes the persisted value, so the public path is safe, but any direct engine caller could shift counterquotes by supplying a different base.
- Exact fix: Always use `persisted.fairPriceCents` (falling back to the last counter) inside the engine and delete the caller override from `NegotiationRoundInput`.
- Positive regression: calling `submitNegotiationOffer` directly with a 10x `fairPriceCents` yields the same counterquote as with the persisted value.
- Negative regression: a session lacking a persisted fair price still falls back to the last counter price.
