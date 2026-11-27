# Stage 1 — Orientation — hands-off delegator

## Stage verdict

Partially functional.

## Scope

Use `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity` and `get_observation` to discover supervisors, direct reports, task status, review backlog, quality/reliability, spend authority and owner capacity, without implying a hierarchy the state lacks.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_delegation_status` `delegation.ts:298`; `get_org_chart` `:99`; single registration (advanced duplicate filtered `registry.ts:185`) | Exposed | source-verified |
| Provider schema / fallback / aliases | status/queue args via fallback keys | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; first-hire availability gating | Enforced | source-verified |
| Handler | `delegationView` in `delegation.ts:115`; `orgChart` `:88` | Real read | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` | Runs | source-verified |
| Persisted state / invariants | `assertOrgHierarchy` `invariants-extra.ts:484` | Guarded | source-verified |
| Observation | readiness crew, no `autonomy` object | Partial | source-verified |
| Ledger / NAV / scoring | no cash at orientation | N/A | source-verified |

## Positive path

`get_org_chart` and `get_delegation_status` derive supervisors from the same `delegationView`, so the owner-led hierarchy is reported consistently; `get_action_capacity` reports real slots, and `get_worker_performance` exposes score/tier/morale/resignation risk.

## Negative / guard path

Write-side tools unlock only after a real hire, but no observation field exposes `reviewThreshold`, `autoVerify` or `delegationQuality`, and there is no `get_autonomy_policy` tool. The agent cannot read back the autonomy dial it set.

## Exact citations

- `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (`:298`)
- `src/farmbench/engine/delegation.ts#delegationView` (`:115`)
- `src/farmbench/engine/delegation.ts#orgChart` (`:88`)
- `src/farmbench/engine/state/invariants-extra.ts#assertOrgHierarchy` (`:484`)
- `src/farmbench/tools/registry.ts` (`:185`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| HD-01 | Medium | No autonomy/policy/delegation-quality readout in observation or a dedicated read tool. |
