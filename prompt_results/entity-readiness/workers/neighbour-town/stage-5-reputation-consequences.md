# Stage 5: Reputation consequences

**Verdict: PARTIAL.** Donation mirrors standing into `neighbour:neighbour-town`, and later reads see it; Night complaints against the town do not mirror.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Right key | PASS | `recordCommunityReputation` writes `neighbour:<id>` (`src/farmbench/engine/reputation.ts:420-427`) |
| Donation writes both stores | PASS | `commitDonation` → `mirrorNeighbourStanding` (`src/farmbench/tools/registry/community.ts:335-384`, `:157-169`) | source-verified |
| Night complaints write both stores | FAIL | `recordNeighbourComplaint` only adjusts the neighbour row (`src/farmbench/engine/community.ts:625-642`); noise/trespass/crop-damage Night signals target the town (`:968-983`, `:1328-1362`) | source-verified |
| Later interaction reads updated standing | PASS | `get_reputation` neighbour branch reads `neighbour.standing` (`src/farmbench/tools/registry/community.ts:421-447`) | source-verified |

## Trace

- Public tools: `donate`, `file_complaint`, `respond_to_complaint`, `get_reputation`.
- Handler: `commitDonation` (`src/farmbench/tools/registry/community.ts:335-384`); `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:625-642`).
- Night caller: `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:20-32`).
- Persisted state: neighbour row and reputation map.
- Observation: `reputation` list (`src/farmbench/engine/observe-views.ts:3699-3708`).
- Ledger / NAV: stage 8.

## Note

See NT-01.
