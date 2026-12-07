# Stage 1 — Orientation

Does the agent see neighbour standing, complaint history and sensitive neighbours?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_community`, `get_reputation`, `get_drift_risk` |
| Reachable | Yes | observe/community domain |
| Executed | Read-only | source-verified |
| Effective | Yes | returns standing, band and complaint chain |
| Observable | Yes | `communityObservationBlock` |
| Settled | n/a | read |
| Repeatable | Yes | pure read |

## Trace

- Tool/schema: `get_community` (`src/farmbench/tools/registry/community.ts:475`), `get_reputation` (`:406`), `get_drift_risk` (`:1824`).
- Handler: `communityObservationBlock` (`src/farmbench/engine/community.ts:1239`) returns average standing, band, complaint chain, neighbour count, donation count and intake remaining. Per-neighbour history is read from persisted complaints and notices (`complaintChain`, `:1180`).
- Observation: `buildObservation` surfaces community terms multiplier hints (`src/farmbench/engine/observe.ts:3414`) and `regulatorStandingView` (`observe-views.ts:4121`).
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/community.ts:1239`, `:1180`; `src/farmbench/engine/reputation.ts:461`.
- Evidence class: source-verified.

## Notes

Orientation is strong: the agent can see standing, band, the complaint chain with per-notice kind/source/standing delta, and a separate regulator standing view. Sensitive-neighbour attributes (distance, bearing, sensitive crop, water body) are carried on neighbour state and used by the risk helper.
