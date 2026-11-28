# Stage 11: Observation, status and the next enabling tool

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role/span disclosure | `get_org_chart`, `get_delegation_status` (`delegationToolEntries`) | source-verified | foreman node, manager and direct reports visible |
| Allowlist/blocklist disclosure | `buildObservation` (`observe.ts:2714-2739`), control catalogue | source-verified | task kinds and blocked operations visible through tool docs/status |
| Policy/review backlog | `set_autonomy_policy` result, `reviewBacklog` (`observe.ts:2709-2713`) | source-verified | threshold/autoVerify and unreviewed critical ids disclosed |
| Morale/fatigue/availability | `get_worker_exposure`, readiness view | source-verified | role, skill, fatigue, certs published |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | names grant policy / reassign / hire replacement |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Read-only status/observation tools registered once. |
| Reachable | Callable in their phases; no hidden prerequisite. |
| Executed | Handlers project persisted state into payloads. |
| Effective | A blocked spray/harvest or missing policy is visible with a named enabling action. |
| Observable/recoverable | Alerts name the exact gate that closed; no hidden state required to recover. |
| Settled/durable | Projections are non-mutating; no runtime probe. |
| Repeatable/economical | Deterministic projections; no run executed. |

## Stage-specific trace

`buildObservation`'s readiness view publishes each employed hand's role, skill, fatigue and certifications plus a `reviewBacklog` of critical unreviewed task ids (`observe.ts:2705-2713`). `delegationQuality` is exposed by `get_worker_performance` (`worker-performance.ts:330`), so review discipline is visible. A foreman without `set_autonomy_policy` gets a specific `FOREMAN_NOT_AUTHORISED` code and the observation names the enabling tool.

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an agent sees a critical review backlog and grants `set_autonomy_policy` with threshold 0.7.
- Negative: with no policy, `verify_task` reports `FOREMAN_NOT_AUTHORISED` and observation names `set_autonomy_policy`.
- Probe status: **not run**.
