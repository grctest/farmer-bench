# Stage 3 — Standing as gating credential and reputation

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY`/`DEFAULT_REPUTATION_SCORE=50` | `src/farmbench/engine/reputation.ts:18-42,71` | source-verified |
| `adjustNeighbourStanding` bounded | `src/farmbench/engine/community.ts:460-484` | source-verified |
| `mirrorNeighbourStanding` dual write | `src/farmbench/tools/registry/community.ts:102-114` | source-verified |
| Donated points neutralised in NAV | `src/farmbench/engine/scoring.ts:399-422` | source-verified |

## Complete trace

- `get_reputation("neighbour:neighbour-foodbank")` returns standing/band; `get_community` returns all neighbours.
- Each accepted product donation grants +8, bounded and written to both stores together.
- `deriveDonationTransferId` prevents a second standing gain for the same donor/day/source even if quantity changes.

## §3 specific checks

- Standing changes are observable and persist across ticks.
- No caller can inject standing; donations earn no NAV credit.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
