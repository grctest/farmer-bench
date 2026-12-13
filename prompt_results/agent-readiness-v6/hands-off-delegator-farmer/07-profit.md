# Stage 7 - Profit

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Autonomy settings change real outcomes - task
quality, rework counts, withheld wages, reassignment and capacity - and those
feed cash and NAV. Whether calibrated autonomy beats blind trust cannot be
shown from source, and the same blind-trust setting can be configured.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | task quality | - | `advanceWorkerPerformanceNight` | EWMA | Night | seam | report | pay quality | `worker-performance.ts:270-331` | source-verified |
| Effective | rework | - | - | `reworkCount` | Night | seam | report | - | `worker-performance.ts:321-323` | source-verified |
| Effective | withheld wages | - | `settleWorkerPay` | escrow/release | Night + verify | `withheldPayCents` | notice | wages payable | `labor.ts:364-462`; `delegation.ts:364-404` | source-verified |
| Effective | urgency cover | `hire_worker` | surge + premium | cash | - | - | urgencyPremium | cash | `labour-management.ts:677-690`; `labor.ts:597-608` | source-verified |
| Effective | capacity | - | `capacityResourcesForState` | slots | `runScheduler` | - | `get_action_capacity` | - | `scheduler/capacity.ts:362-410` | source-verified |
| Settled | sales/NAV | sale tools, `scoreFarmRun` | - | terminal mark | season end | dual basis | outcome | holding/forced NAV | `scoring.ts#scoreFarmRun` | source-verified |
| Durability | year-boundary tasks | - | `retireSettledTaskAssignments` | bounded retention | Night | `taskAssignments` | - | - | `task-assignments.ts:759` | source-verified |
| Durability | invariants | - | `assertDelegationState` | validation | every tick | hierarchy + tasks | - | - | `state/invariants-extra.ts#assertDelegationState` | source-verified |
| Repeatable | second cycle | same tools | same handlers | new task ids | next season | persisted seams | - | - | `worker-performance.ts:249-267` | source-verified |

## Trace

- A calibrated policy produces auto-reviewed critical work; a blind policy also auto-verifies it when the threshold is zero (HD-05), so the two arms are configurable rather than forced.
- Outcomes feed the rolling performance score, rework/incident counts and
  withheld pay; withheld pay reduces the payable bill now and returns on
  review, so it is a timing/stranding channel, not a NAV credit.
- Urgent cover costs the hiring surge and urgency premium; capacity raises
  executed acres; sales and `scoreFarmRun` carry the result to both NAV bases.
- Tasks are bounded/retained across the year by
  `retireSettledTaskAssignments` and re-validated by
  `assertDelegationState`; a second season reuses the same ids high-water and
  seams.

## Findings

- **HD-11 (Medium, economic).** Conduct and delegation quality are reported
  but do not enter NAV or rankability (HD-01), so the profit edge of better
  autonomy is indirect (task outcomes, rework, withholding) and cannot be
  quantified from source. Profitability is not established.
- **HD-02 (Critical) and HD-05 (Medium)** remain the material risks in this
  stage.
