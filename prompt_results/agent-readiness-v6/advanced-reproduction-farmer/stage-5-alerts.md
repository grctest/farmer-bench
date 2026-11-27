# Stage 5 — Alerts (fully functional)

Pending and overdue AI alerts, the status-tool pending count and failure state persist and are projected into observation.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_advanced_reproduction_status` (`tools/registry/advanced-reproduction.ts:90`), `get_observation` |
| Reachable | Pass | source-verified | read-only, all phases |
| Executed | Pass | source-verified | `advancedReproductionAlerts` `engine/advanced-reproduction.ts:431` |
| Effective | Pass | source-verified | status tool returns `pending` count (:108); observation spreads alerts (`observe-views.ts:2882`) |
| Observable | Pass | source-verified | overdue/failed protocols remain on the seam after Night resolution |
| Settled/durable | Pass | source-verified | `advancedReproduction` seam on herd |
| Repeatable | Pass | source-verified | pure derivation |

## Trace

`advancedReproductionAlerts(state)` derives from incomplete protocols and their AI dates plus transfer records. `observe-views.ts` imports it at :28 and spreads the result at :2882 into the observation projection. A failed protocol (`completed:true,succeeded:false`) stays visible for retry planning; the one-incomplete-protocol gate then permits a new booking.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Alerts have live consumers | source-verified | `advanced-reproduction.ts:108`; `observe-views.ts:28,2882` |

No finding at this stage. No runtime probe.
