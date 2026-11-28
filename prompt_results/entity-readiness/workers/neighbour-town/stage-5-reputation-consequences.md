# Stage 5 — Reputation consequences

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordCommunityReputation` ⇒ `neighbour:<id>` | `src/farmbench/engine/reputation.ts:341-348` | source-verified |
| `mirrorNeighbourStanding` writes both stores | `src/farmbench/tools/registry/community.ts:255-266` | source-verified |
| Donation/ complaints move standing | `community.ts:1297-1305,516-533` | source-verified |

## Complete trace

- Donations and complaints mirror neighbour standing into reputation; later trades read persisted standing.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Right key recorded — yes. Later interaction reads update — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
