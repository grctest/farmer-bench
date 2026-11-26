# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** The agent can see role, skill, fatigue, morale, performance, certifications, overdue rosters and herd care reasons, but not the specialty, duty status, standing-duty detail, numeric bedding age or night-work exposure the persona needs.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class |
|---|---|---|
| `crewReadiness` = workerId, role, skill, fatigue, managerId, morale, performance, certifications, spendLimit, qualifiedOperations | `observe-views.ts:1917-1937`; type `observe.ts:733-752` | source-verified |
| `HerdCareObservation` = herdId, due[], neglected, withdrawalTicks, disease, housingHeadroom — no bedding age | `observe.ts:783-794`; `observe-views.ts:1938-1964` | source-verified |
| `standingDutyAlerts` publishes overdue duty alerts (no enablingTool) | `workforce.ts:420-442`; `observe-views.ts:2145` | source-verified |
| `manage_workforce action=gaps` is an explicit read of duties/completions/overdue | `tools/registry/workforce.ts:97-113` | source-verified |
| `get_worker_performance` gives score/tier/failed task IDs and `verify_task` hint | `labor-performance.ts:109-145` | source-verified |
| Labor notice codes (PAYROLL_NOW, DUTY_*, WORKER_*, BEDDING_SHORT, CRITICAL_TASK_REVIEW_FAILED) have no `NOTICE_TOOL_BY_CODE` entry | `observe-alerts.ts:1495-1547` | source-verified |
| No `nightWork`/`dutyStatus`/specialty field anywhere in observation types | `observe.ts:733-794`, `observe-views.ts:1917-1964` | source-verified |
| `buildObservation` is the single projection entry point | `observe.ts:1669`; `observe-views.ts` | source-verified |

## Full trace

1. **Public tool/action + exact schema.** `get_observation` (`get_observation`, phase `*`, generated closed schema), `get_herd_status` (`foundation.ts:290`), `manage_workforce action=gaps`, `get_worker_performance`, `get_task_queue`, `get_org_chart`.
2. **Registration / availability predicate.** All read tools are non-placeholder; `get_observation`/`get_herd_status` are `*`/ herd-scoped; tool availability does not require a hired worker for the generic read.
3. **Handler.** `buildObservation` composes field/herd/crew/work-order/alert/deadline/notice/opportunity views (`observe.ts:1669`, `observe-views.ts`). No mutation.
4. **Engine mutation.** None; observation is derived from persisted state only.
5. **Scheduler / Night caller.** Rebuilt per provider round (`tools.md:24`) and trimmed under truncation with severity-first alerts (`remediation-state.md:17-21`).
6. **Persisted state + invariants.** Reads `labour`, `workerSeams`, `standingDuties`, `care` ledgers, `taskAssignments`; invariant gate runs on persisted reads (`invariants.ts:5`).
7. **Observation / alert.** See matrix. Enabling-tool hint is attached to alerts via `validateRegisteredToolReference` (`observe-alerts.ts:359-372`) and to notices via `noticeEnablingTool` (`:1550-1556`), but labor/duty/bedding codes are absent from that table.
8. **Ledger / NAV settlement.** Observation reports terminal-basis NAV (`tools.md:24`) but does not subtract unpaid wages (LW-05).
9. **Gate result.** Exposed ✓, Reachable ✓, Executed ✓, Effective **partial**, Observable **partial** (LW-08), Settled ✓, Repeatable ✓.

## Findings attached to this stage

- **LW-08 (Medium)** — observation gaps and missing structured enabling tools for labor/duty/bedding notices.
- **LW-05 (High)** — NAV shown to the agent overstates value by unpaid wages.

Fix and regressions: `findings-and-fixes.md`.
