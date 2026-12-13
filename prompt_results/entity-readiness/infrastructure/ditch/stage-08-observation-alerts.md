# Stage 8: Observation and alerts

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Surface | Discloses | file:line | Evidence |
|---|---|---|---|
| `get_infrastructure_status` | full asset record + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, blocking gate details | `src/farmbench/tools/registry/infrastructure.ts:392-440` | source-verified |
| Night due notice | inspection due, `inspect_infrastructure_asset` | `src/farmbench/engine/infrastructure-assets.ts:3262-3298` | source-verified |
| Night failure notice | failed, `repair_infrastructure_asset`, failed ids, kind-specific code | `infrastructure-assets.ts:3299-3400` | source-verified |
| `buildObservation` | asset watch rows (`projectAssetWatch`) plus alert stream | `src/farmbench/engine/observe-views.ts:4438`; `observe.ts#AssetWatchView` | source-verified |
| Field gate in status | `blockingCode`, `failedAssetIds`, `failedKinds`, `scope`, `enablingTool` | `tools/registry/infrastructure.ts:420-438` | source-verified |

Due dates are not hidden: the status row and notices both name the day and the
next tool. Stage verdict: **fully functional**.
