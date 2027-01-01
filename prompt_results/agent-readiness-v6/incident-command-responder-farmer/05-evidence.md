# Stage 5 — Evidence

> Gate: `scoreEventResponse` is advisory-only unless a matching ledger or state mutation
> is proven.

## Verdict

**Functional as advisory.** `scoreEventResponse` is a deterministic pure function with no
ledger posting and no state mutation; the response grade in the disaster view is explicitly
`advisory: true`. The one inconsistency is that an event-linked response is returned with
`responseBasis: 'event'` rather than an advisory flag, even though the score has no
settlement effect (F113-06).

## Evidence matrix

| Gate | Requirement | Current source | Result | Evidence class |
|---|---|---|---|---|
| Exposed | Response grade surfaced to agent/operator | `respond_to_incident` returns `responseScore` + `responseBasis`; `get_incident_status.containmentPct`; `disasterRecoveryView.response.grade` | Pass | source-verified |
| Reachable | Scoring only runs on a response | Caller is only `registry/emergency-response.ts:106` inside `respond_to_incident` | Pass | source-verified |
| Executed | `scoreEventResponse` consumed | Called with `{severity, stage}` and `mitigated`/`monitored` | Pass | source-verified |
| Effective | Score changes a real ledger/state value | None: pure return number; no write | **Pass as advisory** (no matching mutation proven) | source-verified |
| Observable | Advisory status is disclosed | `responseBasis: 'ADVISORY_ONLY'` only when no linked event; event-linked uses `'event'` | **Partial** (F113-06) | source-verified |
| Durable | Grade survives as a settled fact | `incidentResponseGrade` is recomputed from incident state; `disasterRecoveryView.response.advisory = true` | Pass | source-verified |

## Complete trace

### Public tool and schema

- `respond_to_incident` returns the score in its `data` (`registry/emergency-response.ts:115-123`).
- `get_incident_status.containmentPct` (`:144`) exposes the containment rate.
- `disasterRecoveryView` publishes `response: { advisory: true, gradePublished: true,
  grade, containmentRatePct, incidents, enablingTool }` (`disaster-recovery-view.ts:378-388`).

### Registration and availability

- All three tools are in `emergencyResponseToolEntries` → `TOOL_REGISTRY`.
- `disasterRecoveryView` is embedded in the observation externalities block
  (`observe-views.ts`, `disasterRecoveryView(state)`).

### Handler → engine scoring

- `respond_to_incident` handler (`registry/emergency-response.ts:97-124`):
  - resolves linked event by `result.data.eventId` from `state.events`,
  - `severity = linked?.severity ?? result.data.severity`,
  - only when severity is defined computes
    `scoreEventResponse({ severity, stage: linked ? eventStage(linked, state.clock.ticks) : 'active' }, contained ? 'mitigated' : 'monitored')`,
  - returns `responseScore` + `responseBasis: 'event'`, otherwise `responseBasis: 'ADVISORY_ONLY'`.

### `scoreEventResponse` (`engine/events.ts:1382-1394`)

Pure function of `{severity, stage}` and `response`:
- base = 1.0 / 0.6 / 0.3 for high / medium / low.
- `resolved` or `watch` stage returns base.
- otherwise `mitigated` = base, `monitored` = 0.6·base, `none` = 0.4·base (warning) or
  0.2·base, `ignored` = 0.

No ledger access, no state argument, no side effect. Verified by source inspection: its
only production caller is the `respond_to_incident` handler.

### Scheduler / Night

- None. Scoring is synchronous inside the tool call.

### Persisted state and invariants

- The score is **not** persisted. The incident records `actions`, `status`,
  `respondedByTick` but no score field. `incidentResponseGrade` (`:882`) is recomputed
  from `incidentContainmentRate` on read.

### Observation and alerts

- `incidentAlerts` publishes status/remaining actions/deadline but not a response score.
- `disasterRecoveryView.response.advisory === true` is the explicit advisory flag for the
  operator projection; `gradePublished` is separate.

### Ledger / NAV settlement

- None from `scoreEventResponse`. NAV changes only through the separate ledger entries
  posted by `respondToIncident` (repairs/cash) and `advanceIncidentsNight`
  (losses/cash), and through `applyPlaybookAssetEffect` state changes. Those effects do
  not read the response score.

## Findings in this stage

- **F113-06 (Low, new):** event-linked `responseScore` is returned with
  `responseBasis: 'event'`, which does not state that the score is advisory-only.

---

## Implementation status (2026-12-31)

Audit verdict above is the pre-remediation snapshot. Every finding in this stage is
now **Implemented and verified**; see [README.md](README.md) and
[findings-and-fixes.md](findings-and-fixes.md) for current status and evidence.
