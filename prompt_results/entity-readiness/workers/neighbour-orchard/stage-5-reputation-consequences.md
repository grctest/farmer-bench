# Stage 5 — Reputation consequences

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordCommunityReputation` ⇒ `neighbour:<id>` | `src/farmbench/engine/reputation.ts:341-348` | source-verified |
| `mirrorNeighbourStanding` writes both stores | `src/farmbench/tools/registry/community.ts:255-266` | source-verified |
| `landlordReputationKey` for lease → lessor id | `src/farmbench/engine/reputation.ts:167-180` | source-verified |
| Later interaction reads updated standing | `getBuyerStanding`/`neighbourPriceCents` | source-verified |

## Complete trace

- Trade and donation handlers mirror neighbour standing into reputation; spray complaints lower standing (`community.ts:516-533`, `crop-interventions.ts:284-302`).
- Updated standing is read by later trades and NAV.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Right key recorded — yes. Later interaction reads update — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
