# 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional (source-verified).**

## Trace

| Field | Where published |
|---|---|
| Role, skill, fatigue, morale, resignationRisk | `crewReadiness` (`observe-views.ts:7052`) per employed worker |
| Span usage and limit | `directReports`, `spanUsed`, `spanLimit` |
| Autonomy policy | `reviewThreshold`, `autoVerify` (null/false when unset) |
| Review backlog | `reviewBacklog` (`observe.ts:6508`) with `criticalUnreviewed`, task ids and status |
| Allowlist/blocklist | `foremanAllowlist`, `foremanBlockedOperations` (`observe-views.ts:7454`) |
| Skill floors | `taskKindMinSkill` |
| Blocked order alert | `crew:foreman_blocked_order` and review-before-Night alert (`enablingTool: get_task_queue`) |
| Policy projection | `delegationPolicyObservations` (`delegation.ts:543`) per foreman: threshold, autoVerify, pendingCritical, projected auto/fail counts |
| Status tools | `get_worker_performance` returns `reviewThreshold`, `autoVerify`, tier, risk; `get_task_queue` returns tickets and reviewState. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Observation discloses span, policy, reviews, morale/fatigue, allow/block lists | source-verified |
| Alerts name the gate and enabling tool | source-verified |
| Availability reason for time-off is not disclosed (`timeOffDays` absent) | source-verified |
| Runtime observation payload | not re-probed |

## Gaps

- **FOR-11 (Low):** `crewReadiness` omits `timeOffDays` and an explicit `available` flag; an agent must infer from empty `qualifiedOperations`.
- **FOR-02 (Medium):** the allowlist/blocklist pair lacks per-tool scope.
- **FOR-05 (Medium):** the review rejection does not point at `set_autonomy_policy`.
