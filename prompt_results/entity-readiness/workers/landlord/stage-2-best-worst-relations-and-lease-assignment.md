# Stage 2 — Best and worst relations and lease assignment

## Scope

Whether high standing (timely rent, conservation respect, early renewal) improves terms and low
standing (late payment, breaches, hostile relation) produces worse rent or refusal; whether
`negotiationToolEntries` exposes the negotiation path; whether `neg-landlord-standard` is the
profile actually selected.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `negotiationToolEntries` (`advanced-systems.ts:3238`) exposes `get_negotiation_status`, `open_negotiation`, `make_negotiation_offer`, `withdraw_negotiation`, `settle_negotiated_sale` | source-verified | pass (omits `reopen_negotiation`, LL-L1) |
| Exposed | `neg-landlord-standard` in `catalog/data/negotiation/profiles.json`: 5 rounds, 1%/1% concessions, 35% relationship weight, 8% reservation spread, 14-day expiry | source-verified | pass |
| Reachable | `open_negotiation` selects the profile by `profileId` then by `counterpartyKind === 'landlord'`; defaults the counterparty/standing to the landlord reputation key | source-verified | pass with override hole (LL-M4) |
| Executed | `submitNegotiationOffer` → `negotiationRelationshipFactor(profile, score)`; score 0 → factor 1.175, score 100 → 0.825; spread = 8% × factor (9.4% worst, 6.6% best) | source-verified | pass |
| Effective — negotiation | Better standing narrows the landlord spread and lowers the opening concession; worse standing widens both | source-verified | pass |
| Effective — renewal | `leaseRenewalTerms` uses `leaseRentMultiplier = 1.05 − score/1000` (±5%) and refuses renewal when `score < 15` (`lease-engine.ts:714-748`) | source-verified | **partial (LL-H5 refusal is inert)** |
| Effective — renegotiation | `renegotiateLeaseRent` fair rent = `current × cycle × (1 + (50 − score)/1000)` (±5%) and floor 0.9 × fair (`lease-engine.ts:1031`) | source-verified | pass |
| Effective — new lease | `create_lease` posts `catalogLeaseRentPerAcreCents` with **no** standing multiplier or refusal | source-verified | **fail (LL-M6)** |
| Effective — standing moves | Late rent docks −4 once per lease/day (`obligations-night.ts:442`); renewal delta ±1 (`landlordStandingDelta`); renegotiation accept +1 / refuse −2 | source-verified | pass |
| Observable | `get_reputation`, observation `reputation[]`, `get_lease_status` (rent, notice, renewal) | source-verified | pass |
| Settled | Standing persists in `state.reputation` and is bounded 0..100 (`adjustReputation` clamp + `assertReputation`) | source-verified | pass |
| Repeatable | No decay/reset of standing across the year boundary | source-verified | pass |

## Complete trace

- `open_negotiation` → `createNegotiationSession` persists `relationshipScore`,
  `relationshipFactor`, `reservationPriceCents` (hidden), `expiresYearIndex/Day`, `maxRounds`.
- `make_negotiation_offer` → `submitNegotiationOffer` → `counterQuoteForRound` /
  `negotiationAcceptancePriceCents`; `COUNTERED` adds +2 to the session-only relationship score.
- `renewLeasesOnNoticeDay` (day 185) → `leaseRenewalTerms(agreement, landlordScore, timely)` →
  `withLeaseAnnualRent` + `adjustReputation(delta)` + notice.
- `request_rent_renegotiation` → `renegotiateLeaseRent` → pending `RentRenegotiationState`.
- `decide_rent_renegotiation` → `decideRentRenegotiationForState` → `withLeaseAnnualRent` or
  `adjustReputation(+1/−2)`. **Unreachable through the dispatcher** (LL-C1).

## Findings

- LL-M4: confirmation of the landlord profile is caller-controlled (a different `profileId` wins).
- LL-M6: `create_lease` ignores standing entirely — hostile and trusted tenants pay the same.
- LL-H5: a landlord refusal at renewal does not terminate the lease.
- LL-L1: `negotiationToolEntries` omits `reopen_negotiation`.

## Status

**Partially functional** — standing demonstrably moves negotiation, renewal and renegotiation
terms, and bad behaviour (late rent, refused renegotiation) docks standing; but the primary lease
path (`create_lease`) is standing-blind and the refusal branch is cosmetic. Evidence:
source-verified.
