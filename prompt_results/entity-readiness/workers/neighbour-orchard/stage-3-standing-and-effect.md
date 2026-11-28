# Stage 3 — Standing and effect

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `DEFAULT_REPUTATION_SCORE = 50` | `src/farmbench/engine/reputation.ts:71` | source-verified |
| `reputationBand` / price / terms multipliers | `src/farmbench/engine/reputation.ts:96-114` | source-verified |
| `adjustReputation` bounded | `src/farmbench/engine/reputation.ts:199-242` | source-verified |
| Neighbour standing drives `neighbourPriceCents` | `src/farmbench/tools/registry/community.ts:750-755` | source-verified |
| Standing priced in NAV | `src/farmbench/engine/scoring.ts:400-422` | source-verified |

## Complete trace

- Standing stored on `state.neighbours` and mirrored to `neighbour:<id>` reputation; trade price uses `neighbourPriceCents(neighbour.standing, ...)`, never caller label.
- NAV prices standing net of donated points (`scoring.ts:400-422`), undisclosed in status (NB-03).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real price/terms effect from persisted standing — yes. Caller cannot inject band — yes.

## Findings raised here

- NB-03 (Low).
