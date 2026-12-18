# Stage 5 — Observable and recoverable

**Verdict: Pass.** Seed `farmbench-audit-sprayhand-01`, `standard`, 365-day horizon. Evidence: source-verified.

## Evidence matrix

| Requirement | Source symbol | Evidence |
|---|---|---|
| Worker state, prerequisites, next enabling action disclosed | `observe.ts#CrewReadinessObservation` (1767–1799) + `buildObservation` (4013+) `readiness.crew`; `certAttempts`, `nextAttemptDay`, `specialty`, `performance`, `dutyCount`, `overdueDutyIds` | source-verified |
| Field spray decision disclosed | `observe-views.ts#fieldDecisionProjection`, `observe-views.ts:3721` drift decision, `observe.ts:426–450` REI/plant-back disclosure, `get_crop_protection_label` read tool | source-verified |
| Alerts/deadlines/opportunities | `observe.ts#buildObservation` bounded alerts/deadlines/notices/opportunities; `standingDutyAlerts` (workforce.ts:854–878); `workWindowAlerts` | source-verified |
| Specific non-destructive rejection codes | `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `DOMAIN_REJECTION_CODES`; spray codes `LABEL_VIOLATION`, `PPE_REQUIRED`, `UNCLEANED_CHANGEOVER`, `SPRAYER_SETUP_OUT_OF_BOUNDS`, `CERT_RETRY_COOLDOWN`, `EXPIRED_STOCK`, `QUEUED` | source-verified |
| Retry/recovery through public tools | `activate_work_order`, `buy_ppe`, `manage_sprayer clean`, `order_input`, `manage_workforce certify`, `scout_field`, `rest_worker`, `repair_machine` all named as `enablingTool` in refusals | source-verified |
| Enabling hints never point at phantom tools | `enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`, `enabling-tool-aliases.ts#resolveEnablingTool`, `observe-alerts.ts#noticeEnablingTool` | source-verified |
| Rejection path rolls back without consuming chemicals/minting quality | `createSprayWorkOrder` returns `{ state, code, data }` before `createOperationWorkOrder` on every guard (1961–2252); `applySprayLabelChecks` records violations but consumes no inventory | source-verified |

## Complete trace

- Public tool/action + schema: `get_observation`, `get_field_status`, `get_safety_status`, `get_labour_compliance_status`, `get_worker_performance`, `get_drift_risk`, `manage_workforce action=status|gaps`.
- Registration / availability: read tools are phase `'*'` (`tool-catalog.md#Observation and memory`); `get_worker_performance` registered by `labor-performance.ts#laborPerformanceToolEntries`.
- Handler: `observe.ts#buildObservation`, `observe-views.ts#fieldDecisionProjection`, `workforce.ts#standingDutyAlerts`.
- Engine mutation: none (read-only); refusals return the input state unchanged.
- Scheduler/Night: Night notices mirrored onto the deadline wall; work-order pause alerts name `repair_machine` + `activate_work_order`.
- Persisted state / invariants: observation is a projection of persisted seams; `assertStateInvariants` guards their shape.
- Ledger/NAV: rejected calls move no cash; no spurious ledger entry.
- Failure recovery: an uncertified hand sees both cert names and the exam tool; a missing respirator sees `buy_ppe`; high wind sees `get_drift_risk` and a hold; closed work window sees `manage_work_windows`.

No open finding at this stage. Note SPRAY-05 (documentation of caller precedence) is a presentation/metadata defect, not an observability-loop failure.
