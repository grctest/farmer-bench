# Stage 3 — Standing as the gating credential, and reputation

## Scope

`get_reputation` reports landlord standing; the negotiation handler reads `COUNTERPARTY.landlord`
through `landlordReputationKey`; standing bounded and persisted; terms move within a published band;
no caller-injectable standing; standing reaches NAV through scoring.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `get_reputation` (order 83) returns the per-counterparty graph; `counterpartyId` alias admitted | source-verified | pass |
| Exposed | `open_negotiation` reports `standingSource: 'landlord_reputation'`, `relationshipScore`, `resolvedReputationKey` | source-verified | pass |
| Reachable | `get_reputation('landlord')` redirects to `landlordReputationKey(state)` (`reputation.ts:136-146`) | source-verified | pass |
| Executed | `open_negotiation` reads `landlordReputationKey(state, subjectId)` → `getReputationScore` | source-verified | pass (label caveat LL-L2) |
| Effective — band | `negotiationRelationshipFactor` clamps 0.5..1.5 (`RELATIONSHIP_FACTOR_MIN/MAX`); spread 8% × factor; renewal multiplier 0.95..1.05; renegotiation ±5% | source-verified | pass |
| Effective — no injection | `relationshipScore` and `fairPriceCents` are echoed in `ignoredArgs` and never read (`advanced-systems.ts:456-466`); no tool accepts a standing input | source-verified | pass |
| Effective — bounded & persisted | `adjustReputation` clamps `score` to 0..100 (`REPUTATION_MIN_SCORE`/`MAX`), writes `state.reputation`; `assertReputation` validates 0..100 integers and timestamps (`invariants-community.ts:200`) | source-verified | pass |
| Executed — key write | `adjustReputation` writes the raw key; reads redirect `landlord`→named (`reputation.ts:196-230`) | source-verified | **fail (LL-M3)** |
| Settled — NAV | `environmentalQualityBreakdown.landlordStandingCents = (score − 50) × 400` (`scoring.ts:685`), signed into `totalCents` and into `computeNav`; appears in `assertNavBreakdownReconciles` | source-verified | pass |
| Observable | `get_reputation`; observation `reputation[]`; `get_lease_status` | source-verified | pass (stale abstract row LL-M5) |
| Repeatable | Persisted on state; not reset at year boundary; no decay | source-verified | pass |

## Complete trace

1. `TOOL_REGISTRY` → `communityToolEntries` → `get_reputation`.
2. `open_negotiation` (domain `negotiation`, phase `*`) → `landlordReputationKey` → `getReputationScore`
   → `createNegotiationSession(relationshipScore)`.
3. `adjustReputation` writes `state.reputation.counterparties[key]`; called by:
   `obligations-night.ts:442` (late rent, −4), `lease-engine.ts:1675` (renewal delta),
   `lease-engine.ts:1997` (renegotiation accept +1 / refuse −2).
4. `assertStateInvariants` → `assertReputation` (bounds).
5. `computeNav` → `environmentalQualityBreakdown` → `landlordStandingCents`.

## Findings

- LL-M3: `adjustReputation` does not canonicalise the `landlord` key that `getCounterpartyReputation`
  resolves, so a write to the abstract key is orphaned. The committed LAND-06 expectation cannot
  hold against current source.
- LL-M5: the no-arg `reputationReport` lists a pre-seeded `landlord` row (50) alongside the named
  lessor.
- LL-L2: a lease negotiation reports `resolvedReputationKey: 'landlord'` rather than the named key.

## Status

**Partially functional** — bounded, persisted, non-injectable standing reaches terms and NAV; the
key-resolution asymmetry between writer and reader and the duplicate report row are defects.
Evidence: source-verified.
