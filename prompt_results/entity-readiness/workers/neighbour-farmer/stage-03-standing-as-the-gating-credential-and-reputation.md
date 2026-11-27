# Stage 3 — Standing as the gating credential, and reputation

**Stage verdict: Fully functional.** Standing is a bounded persisted value with no hidden friendship credential; `COUNTERPARTY`/`counterpartyKind` classify the farm correctly.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | rep tools |
| Reachable | PASS | standing gate |
| Executed | PASS | handler |
| Effective | PASS | bounded delta |
| Observable and recoverable | PASS | observed |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `adjustNeighbourStanding` bounded/clamped; `recordNeighbourComplaint` -12 default | `engine/community.ts:461,516` | source-verified |
| `driftComplaintRisk` uses wind/distance/sensitivity | `engine/community.ts:571` | source-verified |
| `COUNTERPARTY` and `counterpartyKind` real | `engine/reputation.ts:18; negotiation.ts:31` | source-verified |

## Full trace

- **Public tool + schema.** `get_reputation`. _[source-verified]_
- **Handler.** `adjustNeighbourStanding` clamps to [0,100]. _[source-verified]_
- **Observation.** `get_reputation('neighbour:<id>')` shows standing/complaints. _[source-verified]_

## Consequence

No caller-forge path to arbitrary standing.
