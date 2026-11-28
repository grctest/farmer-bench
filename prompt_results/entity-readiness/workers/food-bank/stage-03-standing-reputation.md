# Stage 3 — Standing as the gating credential, and reputation

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbour:<id>` reputation key | `src/farmbench/engine/community.ts:631-633`; `reputation.ts:341-348` | source-verified |
| `get_reputation` reports neighbour/food-bank key | `src/farmbench/tools/registry/community.ts:303-329` | source-verified |
| `adjustNeighbourStanding` bounded delta | `src/farmbench/engine/community.ts:461-484` | source-verified |
| `recordCommunityReputation` bounded delta | `src/farmbench/engine/reputation.ts:341-348,199-242` | source-verified |
| Donated points tracked separately | `src/farmbench/tools/registry/community.ts:231-242` | source-verified |
| Donated vs priced split not disclosed | `src/farmbench/tools/registry/community.ts:357-368` | source-verified |

## Complete trace

- `commitDonation` mirrors neighbour standing and reputation together (`community.ts:255-266`), persists `donationStandingPoints` for NAV neutralization.
- Replay-stable transfer id (`community.ts:253-259`) prevents a second standing gain for the same donor/day/source.
- NAV prices standing net of donated points (`scoring.ts:400-422`), but status reads do not disclose the split (NB-03).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing bounded/persisted/observable — yes. Caller cannot inject standing — yes. Gain disclosure — NB-03.

## Findings raised here

- NB-03 (Low).
