# 03 — Fan-in

**Question:** how does `buildObservation` merge the feeds into one alert list?

## What the design says

`lat.md/tools.md#Observations` says `buildObservation` projects alerts among
its views; it promises a bounded, actionable-first notice slice but does not
document an alert cap.

## Trace (source-verified)

1. `src/farmbench/engine/observe.ts#buildObservation` calls
   `buildObservationContext(...)` and `buildObservationTail(...)`
   (`observe.ts:5519`).
2. `buildObservationTail` (`src/farmbench/engine/observe-views.ts:7459`) builds
   `alertFanIn` (44 contributions, lines 7597-7668), maps each row through a
   normalisation pass that infers `enablingTool` from
   `enablingTool ?? salesAlertEnablingTool ?? requires ?? /call (tool)/`
   (lines 7654-7665), sorts with
   `alertPriority(left) - alertPriority(right) || byId(left, right)`
   (lines 7666-7669), then calls `mergeAlertsById(alertFanIn)` (line 7670) to
   produce `allAlerts`.
3. `buildObservation` then merges `allAlerts` with `cashFlowAlerts`,
   `domainObservationAlerts(state, options.seed)` and `copperRiskAlerts(state)`
   via `mergeAlertsById` (`observe.ts:6549`), humanises messages and applies a
   final severity sort (`observe.ts:6558-6563`).
4. There is **no cap** in `buildObservation`; the alert list is published in
   full. The provider prompt layer caps at `MAX_PROMPT_ALERTS = 25` by ranked
   severity (`src/farmbench/providers/prompt.ts:228`, `:734`).
5. `domainObservationAlerts` itself ends with
   `mergeAlertsById(alerts.map(finalizeAlert))`
   (`observe-alerts.ts:3731`), and also applies small bounded caps for
   blacklist, elevator and forecast alerts (`capAlertsByPriority`,
   `observe-alerts.ts:6008`).

## Live evidence (runtime-probed, `--seed 1`)

Day 1 fresh session: `alertCount=18`, `sortedByPriority=true`,
`duplicateIds=[]`, severities `{high:1, medium:11, low:6}`.
After two simulated days plus a mid-run sheep purchase and treatment:
`alertCount=36`, severities `{critical:1, high:3, medium:15, low:17}`,
`sortedByPriority=true`, `duplicateIds=[]`.

Reconciling the merged list against the individual zone feed
(`zoneBriefingAlerts`) on the same state: 1 zone alert produced, 0 missing
from `observation.alerts` (`zoneFeed 1 missingFromObservation []`).

## Status

- **Works.** Fan-in is live and deterministic (severity then code-unit id),
  de-duplicates at the fan-in, and re-sorts after the last merge.
- Evidence class: `runtime-probed` + `source-verified`.
- Residual: the alert list is unbounded at the observation layer (Finding F2);
  the prompt layer fixes the practical cap.

