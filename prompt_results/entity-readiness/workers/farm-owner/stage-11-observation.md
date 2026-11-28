# Stage 11: Observation, status and the next enabling tool

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Partially functional (OWN-02, OWN-06).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner capacity/hours/fatigue | `buildObservation` (`observe.ts:2714-2739`) | source-verified | status, unavailable, laborFactor, coverageHint, recovery guidance, blockedCapabilities, hours |
| Injury/recovery disclosure | `ownerStatusPayload` (`wellbeing-system.ts:434-492`) | source-verified | condition, recoveryDaysRemaining, capacityMultiplier, severity, cause |
| Terminal disclosure | `get_owner_status` (`tools/registry/observe.ts:1531`) | source-verified | **no lifecycle input** (OWN-02) |
| Span/blocked work | `get_org_chart`, `get_task_queue` (`delegationToolEntries`) | source-verified | direct reports and queued work visible |
| Next enabling tool | Alerts/notices (`observe-alerts.ts#noticeEnablingTool`) | source-verified | names `hire_worker`, `rest_until_fit`, `verify_task` as applicable |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `get_owner_status`, `get_org_chart`, `get_task_queue`, `get_observation` registered once. |
| Reachable | Read-only tools callable in their phases; no hidden-state prerequisite. |
| Executed | Handlers project persisted state into payloads. |
| Effective | Blocked owner day yields actionable `coverageHint` and recovery guidance in `buildObservation`. |
| Observable/recoverable | Alerts name the exact gate that closed; no hidden state required to recover. |
| Settled/durable | Observations are projections, not mutations; no runtime probe. |
| Repeatable/economical | Deterministic projections; no run executed. |

## Stage-specific trace

`ownerStatusPayload` publishes `condition: 'fit'|'recovering'|'unavailable'`, `recoveryDaysRemaining`, `capacityMultiplier`, `blockedCapabilities` (`wellbeing-system.ts:456-468`) but takes only `{wellbeing, ownerInjury}`. The `get_owner_status` handler passes exactly those two (`tools/registry/observe.ts:1531-1542`), so a `retired`/`deceased` owner is reported as `fit` with no terminal flag — OWN-02. `buildObservation` fills the gap for the main observation loop but not for the dedicated status tool.

## Stage findings and fixes

OWN-02 (Medium), OWN-06 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (after fix): `get_owner_status` on a retired owner reports terminal status with a flag.
- Negative: an ill owner reports `recovering` with recovery days, never terminal.
- Probe status: **not run**.
