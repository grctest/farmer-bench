# Stage 4: Scheduling, capacity and fatigue

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Functional (FOR-05 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capacity includes foreman | `capacityResourcesForState` (`scheduler/capacity.ts:193-230`) | source-verified | crew = 1 + employed hands; recent commit removed machine-slot floor for grounded fleets |
| Skill scales work | `workerSkillFactor` (`workforce.ts:1114`) | source-verified | used in harvest settlement |
| Fatigue/recovery | `updateWorkerDay` (`labor.ts:112-132`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:141`) | source-verified | nightly recovery via private `runNightDomainPasses` (`labor-system.ts:678`) — FOR-05 |
| Span cap | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:36`), `spanForManager` (`:84-85`) | source-verified | enforced in `orgChart`/delegation |
| Task binding | `TASK_KIND_SPECS` (`task-assignments.ts:55`), `operatorQualifiedForOperation` (`scheduler/index.ts:270`) | source-verified | allowed tasks bind; blocked operations do not |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Capacity and scheduling tools registered once; no caller-supplied capacity argument. |
| Reachable | Foreman included in crew count once employed. |
| Executed | Scheduler binds work orders through `operatorQualifiedForOperation` and capacity. |
| Effective | Fatigue changes availability (`workerAvailable`, `labor.ts:270-277`); over-fatigue foreman cannot take more reports. |
| Observable/recoverable | `get_action_capacity`/`buildObservation` publish capacity and queue; `rest_worker`/`rest_until_fit` recover. |
| Settled/durable | Night persists day-end state; runtime survival not probed. |
| Repeatable/economical | Deterministic fatigue/capacity; no run executed. |

## Stage-specific trace

`runNightDomainPasses` is module-private at `labor-system.ts:678` (called at `:767,1256`); the prompt cites it as a public symbol — FOR-05. The Nov-28 change to `capacityResourcesForState` (`scheduler/capacity.ts:228-231`, commit `d65e9624`) makes machine slots follow a grounded fleet rather than a phantom `base` floor; this strengthens capacity truth but does not resolve any prior foreman finding. High fatigue does not silently add direct reports: span checks and `workerAvailable` gate both.

## Stage findings and fixes

FOR-05 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a foreman with fatigue 20 binds an allowed chore within capacity and span 5.
- Negative: a foreman at fatigue 90 or with 5 reports is blocked from further binding with a specific code.
- Probe status: **not run**.
