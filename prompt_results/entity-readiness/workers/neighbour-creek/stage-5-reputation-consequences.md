# Stage 5 — Reputation consequences

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordCommunityReputation` ⇒ `neighbour:<id>` | `src/farmbench/engine/reputation.ts:341-348` | source-verified |
| `mirrorNeighbourStanding` writes both stores | `src/farmbench/tools/registry/community.ts:255-266` | source-verified |
| Drift complaint lowers standing | `src/farmbench/engine/community.ts:516-533`; `crop-interventions.ts:284-302` | source-verified |
| `landlordReputationKey` separate lease key | `src/farmbench/engine/reputation.ts:167-180` | source-verified |

## Complete trace

- Complaints against the farm target nearest sensitive neighbour (`community.ts:672-694`), which includes water bodies; standing drops and reputation mirrors.
- Later interactions read persisted standing.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Right key recorded — yes. Later interaction reads update — yes.

## Findings raised here

- None beyond `findings-and-fixes.md`.
