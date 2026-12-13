# Stage 10 - Observation and alerts

**Stage question:** Do `get_field_status`, `buildObservation`, the notice caps and `zoneBriefingAlerts` disclose the one-to-six-zone model, the next enabling tool and the deadline, with no hidden notice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `get_field_status` publishes zone rows and per-zone soil/stand summaries | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (525, 537-559) | source-verified | confirmed |
| `get_management_zones` is the paged zone reader | `src/farmbench/tools/registry/advanced-systems.ts` (2585-2600) | source-verified | confirmed |
| Zone stress/complete alerts have cause chains and guidance | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (544-620), `#zoneAlertGuidance` | source-verified | confirmed |
| Zone briefings reach observation as alert rows with enabling tools | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58); `observe-views.ts` (4384) | source-verified | confirmed |
| Critical zone/pen alerts can interrupt a multi-day sleep | `zone-observation.ts#criticalWakeAlerts` (80-87), `#shouldWakeEarlyForAlerts` (94-100) | source-verified | confirmed |
| Notices are capped at 100 and near-term deadlines use 3 days | `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (31), `#NEAR_TERM_DEADLINE_DAYS` (34) | source-verified | confirmed |
| Lease notice/renewal deadlines are observed with enabling tools | `src/farmbench/engine/observe-alerts.ts` (705-725) | source-verified | confirmed |
| Zone pest/disease levels are written by the spillover producer on zone spray/irrigation | `crop-zone-commit.ts` (1460, 1503, 1674-1728) | source-verified | confirmed |

## Trace

`get_field_status{field_ids:[...], include_zones:true}` → field row + zone rows → `buildObservation` → `zoneBriefingAlerts` → alert rows (capped) with severity and enabling tool → agent sees the next action and deadline.

## Gaps

- None source-verified.
