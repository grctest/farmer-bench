# Stage — Observation and alerts (river_bottom_80 (River bottom 80))

`get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, lease-notice alerts and `zoneBriefingAlerts` disclose the parcel's features, next enabling tool and deadlines.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Observation | `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts). | source-verified | present |
| Notice caps | MAX_OBSERVED_NOTICES=25 (observability remediation) | source-verified | present |
| Enabling tools | observe-alerts.ts#noticeEnablingTool | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `get_land_auctions`, `get_observation`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Read-only.
- **Engine mutation:** None.
- **Scheduler/Night:** n/a
- **Persisted state/invariants:** n/a
- **Observation:** `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts).
- **Ledger/NAV:** None.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
