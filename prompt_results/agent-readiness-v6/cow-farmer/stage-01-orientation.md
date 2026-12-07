# Stage 1: Orientation

Whether the agent can see calving dates, lactation stage, care-due reasons, feed cover, manure standing and the next enabling tool.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage status`, `get_profit_levers`, `get_observation` named in `lat.md/tool-catalog.md`/`lat.md/livestock.md`. |
| Reachable | Verified (doc) | Read-only status tools; dairy-status discovery is recorded as resolved (COW-02). |
| Executed | Partial | Observation builder `engine/observe.ts#buildObservation`; not re-probed. |
| Effective | Partial | Manure readiness merges MMP/storage/application records with enabling tools (`engine/observe.ts#manureReadinessObservation`, COW-03 resolved). |
| Observable | Verified (doc) | Alerts name enabling tools; dry-off alert threshold is wrong (COW-A). |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: status/observation reads above.
- Registration/availability: status tools in their registry groups.
- Handler: observation projections.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads herd, milk, manure, reproduction state.
- Observation/alert: `buildObservation`, `manureReadinessObservation`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: committed-artifact + source-verified symbol existence.

## Verdict

Partially functional. Discovery is well covered on paper; the dry-off alert disagrees with the production cutoff (COW-A), which misleads the agent about lactation stage.
