# Stage 3 — Standing and effect

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `DEFAULT_REPUTATION_SCORE=50`, bands, price/terms multipliers | `src/farmbench/engine/reputation.ts:71,96-114` | source-verified |
| `communityStandingBand`/standing multipliers | `src/farmbench/engine/community.ts:119-140` | source-verified |
| `neighbourPriceCents` from persisted standing | `src/farmbench/tools/registry/community.ts:117-126,751-755,854-859` | source-verified |
| `adjustNeighbourStanding` bounded | `src/farmbench/engine/community.ts:460-484` | source-verified |

## Complete trace

- Price/terms multipliers derive from `neighbour.standing`, never a caller label.
- `mirrorNeighbourStanding` writes neighbour record + `neighbour:<id>` reputation together; `recordNeighbourComplaint` docks standing by kind/magnitude.
- NAV prices neighbour standing (net of donated points) in `scoreFarmRun`.

## §3 specific checks

- Standing is bounded 0..100 and persisted.
- It changes real local exchange price/terms and the NAV standing line.
- A caller cannot inject a band; `get_reputation` derives it from state.

## Findings raised here

- NB-03 (Low)
