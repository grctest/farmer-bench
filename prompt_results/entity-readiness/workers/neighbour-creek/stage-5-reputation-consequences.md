# Stage 5 — Reputation consequences

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordCommunityReputation` writes `neighbour:<id>` | `src/farmbench/engine/reputation.ts:341-348` | source-verified |
| `mirrorNeighbourStanding` dual write | `src/farmbench/tools/registry/community.ts:102-114` | source-verified |
| `neighbourReputationKey` | `src/farmbench/engine/community.ts:630-633` | source-verified |
| `reputationReport` sorted keys | `src/farmbench/engine/reputation.ts:350-380` | source-verified |

## Complete trace

- Writers resolve the key through the helper, not a caller string.
- Later `get_reputation`/`get_community` reads the updated standing from state.
- The reputation graph is sorted, bounded and persisted with the state snapshot.

## §3 specific checks

- The correct `neighbour:<id>` key is recorded and read back.
- No caller-forged key path found in live neighbour tools.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
