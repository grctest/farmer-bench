# Stage 3: Standing and effect

**Verdict: PARTIAL.** Milltown standing is persisted and correctly mirrored, but it has almost no priced consequence: the donated portion is neutralized in NAV and a town cannot trade.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Default score 50 | PASS | `COMMUNITY_DEFAULT_STANDING = 50` (`src/farmbench/engine/community.ts:86`); `DEFAULT_REPUTATION_SCORE = 50` (`src/farmbench/engine/reputation.ts:71`) | source-verified |
| Band | PASS | `communityStandingBand` (`src/farmbench/engine/community.ts:132-139`) | source-verified |
| Price/terms multipliers | PARTIAL | `communityStandingMultiplier`/`communityTermsMultiplier` exist (`:142-153`) but are applied only in neighbour trade (`src/farmbench/tools/registry/community.ts:171-181`), and town is not in `TRADE_COUNTERPARTY_KINDS` (`src/farmbench/engine/community.ts:99-102`) | source-verified |
| `adjustReputation` effect | PASS | donation writes both stores (`src/farmbench/tools/registry/community.ts:157-169`, `:335-384`) | source-verified |
| Standing affects drift exposure | PASS | town drift radius 3 km and sensitivity 0.5 (`src/farmbench/engine/community.ts:652-661`, `:761-768`) | source-verified |
| Standing affects NAV | PARTIAL (corrected) | donated points removed from priced standing (`src/farmbench/engine/scoring.ts:432-446`), but non-donation standing is priced at 400 cents/point around 50 (`:424-447`, `:258-260`) - e.g. +5 from `share_equipment` (`src/farmbench/tools/registry/community.ts:1240-1245`) is not neutralized | source-verified |
| Noise complaint targeting | PASS | `complaintTargetForKind('noise')` picks the town (`src/farmbench/engine/community.ts:968-973`) | source-verified |

## Trace

- Public tool/action: `donate`, `get_drift_risk`, `get_community`.
- Handler: `commitDonation` (`src/farmbench/tools/registry/community.ts:335-384`).
- Engine mutation: `adjustNeighbourStanding` + `recordCommunityReputation` (`:157-169`).
- Persisted state: `neighbour.standing`, `donationStandingPoints`.
- Observation / alert: `communityReport` (`src/farmbench/engine/community.ts:534-565`).
- Ledger / NAV: donation standing is NAV-neutral by design.

## Note

The documented "standing changes price/terms" reality is absent for the town. See NT-02.
