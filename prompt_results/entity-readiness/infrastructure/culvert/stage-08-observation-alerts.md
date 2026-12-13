# Stage 8: Observation and alerts

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Surface | Discloses | file:line | Evidence |
|---|---|---|---|
| `get_infrastructure_status` | record + overdue, days until due, next tool, service factor/availability, blocking gate | `src/farmbench/tools/registry/infrastructure.ts:392-440` | source-verified |
| Due notice | day, next tool `inspect_infrastructure_asset` | `src/farmbench/engine/infrastructure-assets.ts:3262-3298` | source-verified |
| Failure notice | failed state, `repair_infrastructure_asset`, kind code | `infrastructure-assets.ts:3299-3400` | source-verified |
| `buildObservation` | asset-watch rows and alerts | `src/farmbench/engine/observe-views.ts:4438` | source-verified |

Due dates, condition, failure and the next enabling tool are all disclosed; no
hidden state was found for this asset. Stage verdict: **fully functional**.
