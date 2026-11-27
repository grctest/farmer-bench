# Stage 7 — Safety, complaints and health of the relationship

**Stage verdict: Fully functional.** `driftComplaintRisk` and `recordNeighbourComplaint` turn drift into a persisted complaint with standing loss; `file_complaint`/`respond_to_complaint` provide recovery.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | complaint tools |
| Reachable | PASS | neighbour targets |
| Executed | PASS | persisted complaint |
| Effective | PASS | standing drop |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | bounded persist |
| Repeatable and economical | PASS | recovery |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `adjustNeighbourStanding` bounded/clamped; `recordNeighbourComplaint` -12 default | `engine/community.ts:461,516` | source-verified |
| `driftComplaintRisk` uses wind/distance/sensitivity | `engine/community.ts:571` | source-verified |
| `file_complaint`/`respond_to_complaint` | `tools/registry/community.ts:1373,1516` | source-verified |

## Full trace

- **Handler.** `respond_to_complaint` funds mitigation and restores bounded standing. _[source-verified]_

## Consequence

Repeated complaints escalate via complaint count; not log-only.
