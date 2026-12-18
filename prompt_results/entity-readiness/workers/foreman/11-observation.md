# Stage 11 — Observation, status and the next enabling tool

**Gates assessed:** Exposed, Observable/recoverable. **Result: Pass.** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Foreman role/span disclosed | `get_org_chart` (`delegation tool :120-131`) emits role + directReports; `crewReadiness` publishes `spanUsed`/`spanLimit` (`observe-views.ts:4747-4749`); owner span `observe.ts:4650-4662` | source-verified |
| Allowlist/blocklist/skill floors disclosed | `observe-views.ts#buildObservationContext` :4884-4891 | source-verified |
| Autonomy policy + review backlog disclosed | `delegationPolicyObservations` (`observe.ts:4635-4637`); `reviewBacklog` :4642-4649; `crew:review_backlog` alert :4986-4997 | source-verified |
| Morale/fatigue/availability disclosed | `workerPerformanceReport` (`worker-performance.ts:368-403`) via `get_worker_performance`; `crewReadiness` (`observe-views.ts:4571-...`); `get_worker_exposure` | source-verified |
| Blocked operations next tool disclosed | `crew:foreman_blocked_order` alert message + `enablingTool:'delegate_work_order'` (`observe-views.ts:5007-5033`) | source-verified |
| Specific rejection codes registered | `tools/tool-codes.ts:414,504,512,514,528,649,674` (`APPROVAL_REQUIRED`, `FOREMAN_NOT_AUTHORISED`, `MANAGER_NOT_FOREMAN`, `NOT_TASK_MANAGER`, `SPAN_EXCEEDED`, `AUTONOMY_POLICY_BLOCKED`, `MANAGER_EXHAUSTED`) | source-verified |
| Enabling tools attached by handlers | `set_autonomy_policy` → `promote_worker`/`hire_worker` (`labor-performance.ts:94-102`); `verify_task` → `set_autonomy_policy` (`delegation tool :106-111`); `assign_report` → `set_worker_schedule` (:58-60); `get_worker_performance` → `verify_task` (:146) | source-verified |
| Rejections non-destructive | handlers return unchanged `state` on every refusal branch | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_worker_exposure`, `get_delegation_status` domain `delegation` (no active-domain prerequisite, so always callable).
- **Registration/availability:** read-only tools phase `'*'`; write-side tools gated behind the first hire via `available`.
- **Handler:** observation builders are pure reads; `orgChart`, `delegationView`, `delegationPolicyObservations` share one authority.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `runTick` snapshot/observation projection (`engine/tick.ts#runTick` :83-...); `invokeTool` wraps results with `observationWithSessionContext` (`dispatcher.ts:1048-1060`).
- **Persisted state/invariants:** read-only; no state writes.
- **Observation/alert:** as tabulated; all enabling tools resolve to registered names (`registry.ts#enablingToolCoverageReport` :1010-1015).
- **Ledger/NAV:** none.
- **Exact source symbols:** `buildObservation`, `buildObservationContext`, `orgChart`, `delegationView`, `delegationPolicyObservations`, `workerPerformanceReport`, `crewReadiness`, `tool-codes`.
- **Evidence class:** source-verified.

## Assessment

All gates pass for what is published: the agent can see role, span usage, allowlist/blocklist, policy, review backlog, morale/fatigue/availability and the next enabling action. The defects are on the *input* side (F-C1/F-H1/F-H2), not on the read surface. Note F-M2: `get_delegation_status`'s description promises "restricted tool allowlists" but its payload omits them (the generic `buildObservation` carries them).
