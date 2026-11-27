# Stage 10 — Drift, neighbours and pollinators

**Stage verdict: Partially functional.** `driftComplaintRisk` and `recordNeighbourComplaint` turn an upwind/high-wind/high-rate spray into a standing-lowering complaint with economic consequences.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | complaint tools |
| Reachable | PASS | neighbour targets |
| Executed | PASS | complaint write |
| Effective | PASS | standing drop |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | escalate |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `driftComplaintRisk`/`recordNeighbourComplaint`/`adjustNeighbourStanding` live | `engine/community.ts:571,516,461` | source-verified |
| `adjustNeighbourStanding` bounded | `engine/community.ts:461` | source-verified |

## Full trace

- **Public tool + schema.** `get_drift_risk`, `file_complaint`, `respond_to_complaint`. _[source-verified]_
- **Handler.** `recordNeighbourComplaint` lowers standing and increments complaints. _[source-verified]_

## Consequence

Drift has concrete reputational/economic consequence; no log-only behaviour.
