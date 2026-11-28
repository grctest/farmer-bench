# Stage 3 — Standing and effect

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `DEFAULT_REPUTATION_SCORE = 50` | `src/farmbench/engine/reputation.ts:71` | source-verified |
| Bands/price/terms multipliers | `src/farmbench/engine/reputation.ts:96-114` | source-verified |
| Bounded `adjustReputation` | `src/farmbench/engine/reputation.ts:199-242` | source-verified |
| Neighbour standing into `neighbourPriceCents` | `src/farmbench/tools/registry/community.ts:750-755` | source-verified |
| NAV standing line | `src/farmbench/engine/scoring.ts:400-422` | source-verified |

## Complete trace

- Standing persisted on neighbour record and mirrored to `neighbour:<id>`; trade price from persisted standing.
- NAV effect undisclosed in status (NB-03).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real price/terms effect from persisted standing — yes. No caller injection — yes.

## Findings raised here

- NB-03 (Low).
