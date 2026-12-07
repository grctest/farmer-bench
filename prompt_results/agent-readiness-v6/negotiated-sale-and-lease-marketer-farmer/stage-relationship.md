# Stage 3 — Relationship

`negotiationRelationshipFactor` is supposed to change terms from persisted standing and remember a concession across rounds.

Verdict: **Partially functional** (F108-01: factor is computed once at open; conceded rounds never update it).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `negotiationRelationshipFactor(profile, relationshipScore)` (`src/farmbench/engine/negotiation.ts:162-178`), clamped to [0.5, 1.5] (`:150-152`). | source-verified |
| Reachable | Score seeded from buyer standing / landlord reputation at open (`advanced-systems.ts:400-410, 426-439`). | source-verified |
| Executed | Factor used in reservation spread and opening concession (`negotiation.ts:193-199, 229-235`). | source-verified |
| **Missing** | `submitNegotiationOffer` (`negotiation.ts:366-470`) never reads or writes `session.relationshipScore`/`relationshipFactor`; counterquotes reuse the open-time score (`:451`). | source-verified |
| Persisted | Score/factor stored on session at open (`negotiation.ts:328-333`) and validated bounded (`invariants-advanced-systems.ts:478-479`). | source-verified |
| Concession memory | Per-round movement comes from the static `per_round_concession_pct`, not from any remembered relationship change (`negotiation.ts:269-275`). | source-verified |

## Trace

- Tool/action: `make_negotiation_offer` rounds.
- Handler/engine: `submitNegotiationOffer` → `counterQuoteForRound` → `openingCounterQuoteCents`/`seededReservationPriceCents`.
- Engine mutation: none to relationship fields after open.
- Persisted state: `relationshipScore`, `relationshipFactor` frozen at open-time values.
- Source symbols: `negotiation.ts#negotiationRelationshipFactor`, `advanced-systems.ts:408-436`.
- Evidence class: source-verified; runtime not re-probed.
