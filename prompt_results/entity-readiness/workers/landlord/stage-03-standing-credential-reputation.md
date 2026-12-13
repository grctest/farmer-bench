# Stage 3 - Standing as the gating credential, and reputation

Stage verdict: **Fully functional** technically.

Landlord standing is bounded, persisted and derived from the one lessor key; no caller can inject it; and it reaches NAV.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Bounded and persisted | Reputation records clamp to the published 0..100 band; `adjustReputation` is the only writer (reputation.ts). |
| One key | [[src/farmbench/engine/reputation.ts#landlordReputationKey]] (165-189) shared by renewal, renegotiation and NAV. |
| No caller injection | `open_negotiation` ignores `relationshipScore` (advanced-systems.ts:455-480); `negotiate_lease` reads the score from state (registry/community.ts:1700-1705). |
| Terms band | `leaseRentMultiplier` and the 5% renegotiation cap bound the effect (lease-engine.ts:695-704; community.ts:1705-1712). |
| NAV | [[src/farmbench/engine/scoring.ts#scoreFarmRun]] prices landlord standing at 691-695 (`landlordScore - DEFAULT_REPUTATION_SCORE` times `STANDING_CENTS_PER_POINT`). |
| Reputation readout | `get_reputation` (registry/community.ts:417-485). |

## Findings

None.
