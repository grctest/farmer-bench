# 11 — Observation and recovery

**Stage verdict: partially functional.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| `buildObservation` owner block | `observe.ts:6520-6534` publishes `ownerStatusPayload` (fatigue, stress, sleepDebt, score, band, slipRate, restDayRecommended, hoursWorked), `ownerHoursForState` (`ownerHoursBudget`, `ownerHoursUsed`, `ownerHoursCap`, `ownerOvertimeMultiplier`, `ownerOvertimeHours`), `directReports`, `spanUsed`, `spanLimit` | source-verified |
| Owner capacity multiplier | `Observation.owner` declares `capacityMultiplier?: number` (`observe.ts:4778`) but it is never assigned; grep finds one occurrence total (F-01) | source-verified |
| Worker availability disclosure | `readiness.crew` carries role, skill, fatigue, injuries, illnesses, `qualifiedOperations`, hours used, shift cap, `spanUsed`/`spanLimit` (`observe-views.ts:7200-7250`) | source-verified |
| Status tools | `get_owner_status` (`registry/observe.ts:1815`), `get_action_capacity` (`registry/scheduler.ts:194`), `get_worker_exposure` (`registry/labor.ts:2158`) | source-verified |
| Next useful action | `crewHint` from `crewStrategyHint` (`observe.ts:6041`); `projectedHoursAfterBinding`, `enablingTool: 'end_day'` / `'rest_worker'`, `enablingTool: 'hire_worker'` on rejections | source-verified |
| Illness / assignment recovery | `WORKER_ILLNESS` notice says `reassign scheduled work`; `assign_task`/`delegate_work_order` refusals include `enablingTool` (`registry/labor.ts:1190`, `tools/registry/delegation.ts:310-330`) | source-verified |
| Hidden state | Owner hours/fatigue are state-derived (no caller booleans); no hidden state required for recovery | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — observation + status tools | `observe.ts:6520`, `TOOL_REGISTRY` |
| Reachable | yes — read-only, always available | `registry/observe.ts:1815` |
| Executed | yes — projected from persisted state | source-verified |
| Effective | partial — `capacityMultiplier` missing (F-01) | source-verified |
| Observable | yes — hours, workload, span, availability, next action | source-verified |
| Settled / durable | yes — same values the scheduler reads | `capacity.ts` |
| Repeatable | not re-probed | — |

## Gaps

- **F-01 (Medium):** `owner.capacityMultiplier` declared but never populated; the committed
  test asserts `owner.capacityMultiplier === 1`.
- **F-07 (Low):** observation/qualification expose fatigue but not the `ownerWellbeingScore < 30`
  activation gate.
