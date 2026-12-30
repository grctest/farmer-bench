# Stage 4 — Negotiation profile and scheduling of rounds

## Scope

`neg-landlord-standard`: exactly 5 rounds, 1%/1% concession schedule, 35% relationship weight, 8%
reservation spread, 14-day expiry; rounds driven by the handler; expiry closes or resets; weight
shifts terms; a missed deadline is observable and recoverable. Round budget and expiry act as the
landlord's capacity/fatigue limit.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `catalog/data/negotiation/profiles.json` `neg-landlord-standard`: `max_rounds:5`, `initial_concession_pct:1`, `per_round_concession_pct:1`, `relationship_weight_pct:35`, `reservation_spread_pct:8`, `expiry_days:14` | source-verified | pass |
| Reachable | `open_negotiation` selects this profile by `profileId` or `counterpartyKind:'landlord'` | source-verified | pass (override LL-M4) |
| Executed | `createNegotiationSession` sets `maxRounds = profile.max_rounds`, `expiresYearIndex/Day = addDays(opened, expiry_days)`, hidden `reservationPriceCents` | source-verified | pass |
| Executed | `submitNegotiationOffer` increments `nextRound(offers)`, returns `REFUSED` at `round > maxRounds` and `REFUSED` at `round >= maxRounds` when unaccepted; `COUNTERED` appends the farmer offer plus a seeded counter quote | source-verified | pass |
| Executed | `isExpired` compares year/day: `year > expiresYear || (year === expiresYear && day > expiresDay)`; `submitNegotiationOffer` marks `status:'expired'` and returns `EXPIRED` | source-verified | pass |
| Executed | `financial-lifecycle.ts` sweeps `expireNegotiationSessions` on Night, emits `NOTICE-NEGOTIATION-EXPIRED` with `reopen_negotiation` guidance | source-verified | pass |
| Effective | `negotiationRelationshipFactor` (weight 35%) clamps to 0.5..1.5, so relation weight scales both opening concession and spread | source-verified | pass |
| Effective — expiry resets | `reopenNegotiationSession` re-seeds the reservation from the reopen day (so repeated reopens cannot bisect it), resets offers and expiry under the same id | source-verified | pass |
| Observable | `get_negotiation_status` / `publicNegotiationSessions` expose `status, maxRounds, relationshipScore, relationshipFactor, offers, expiresYearIndex, expiresDay, agreedPriceCents`; `namedDeadlines` adds `negotiation:<id>:expiry` → `get_negotiation_status` | source-verified | pass (no `roundsRemaining`, LL-M9) |
| Settled | Accepted session settles through `settle_negotiated_sale` (output) or `settle_negotiated_lease` (lease); settled sessions are marked `note:'settled'` and cannot reopen | source-verified | pass |
| Repeatable | Seeded from `context.seed` + session id + opened day; deterministic | source-verified | pass |

## Complete trace

1. `open_negotiation` (`advanced-systems.ts:393`) → profile lookup → `createNegotiationSession` →
   `state.negotiation.sessions` + `lastNegotiationYearIndex/Day`.
2. `make_negotiation_offer` (`advanced-systems.ts:535`) → `submitNegotiationOffer` →
   updated session in `state.negotiation.sessions`.
3. `get_negotiation_status` → `publicNegotiationSessions` (redacts `reservationPriceCents`, keeps
   one latest counterparty offer per round).
4. Night: `advanceFinancialLifecycles` expires sessions and emits the notice.
5. `reopen_negotiation` (leases.ts) → `reopenNegotiationSession`.

## Findings

- LL-M4: a caller can open a lease negotiation with a non-landlord `profileId`.
- LL-M9: no `roundsRemaining` / next enabling action in the session readout; expired decision
  returns `ALREADY_DECIDED` instead of `EXPIRED` (see stage 13).
- LL-L1: `negotiationToolEntries` omits `reopen_negotiation`.

## Status

**Functional (with caveats)** — the profile constants match the design exactly and the round/expiry
mechanics are driven by the engine with a recoverable reopen path. Evidence: source-verified; no
runtime probe.
