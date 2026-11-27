# Stage 4 — Standing (nuisance-complaint farmer)

## Design intent

`lat.md/community-welfare.md#Community standing` defines 0–100 standing with bands and multipliers; `lat.md/scoring.md#NAV and outcomes` requires standing to translate into economics rather than a decorative number.

## Exposed / reachable / functional — fully ready

- `adjustNeighbourStanding` (`src/farmbench/engine/community.ts:234-257`) is the single bounded mutation used by every complaint path, `donate`, `negotiate_lease` fallout, and `respond_to_complaint`.
- `communityStandingMultiplier(standing) = 0.95 + standing/1000` (`:91-93`) and the monotonic `communityTermsMultiplier(standing) = 1 - (standing-50)/1000` (`:99-102`) are both **live** through `neighbourPriceCents` (`tools/registry/community.ts:36-46`) at `trade_with_neighbour` (`:167-171`), so better standing earns a higher sell price and a lower buy price.
- Standing enters NAV directly: `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:248-363`) adds per-neighbour `(standing - 50) × 400¢` (`:222-224,329-338`), and the bucket is applied to book NAV at `scoring.ts:438` via `environmentalQualityCents` (`:365-368`). Both forcing and holding bases therefore price standing.
- `communityStandingNavHint` (`:925-928`) and `communityConductScore` (`:918-923`) expose the same signal to reads/observation.

## Broken / missing for an AI agent

- No blocking gap. The buy-side sign is correct (`communityTermsMultiplier` rises with standing → lower buy price), fixing the prior "perversely signed" finding.
- The NAV adjustment is a simple book mark, not a cash conversion; an agent must use `trade_with_neighbour` or realize it through NAV. This is a design choice, not a wiring defect.

## How to fix

None required; optionally echo the standing price multiplier and NAV delta in `get_community` result data so the agent can quantify the consequence of a complaint.
