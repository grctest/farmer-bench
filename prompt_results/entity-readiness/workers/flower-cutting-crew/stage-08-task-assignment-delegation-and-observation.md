# Stage 8: Task assignment, delegation and observation

## Claim under audit

Verify `TASK_KIND_SPECS`, `setStandingDuty`, delegation and `buildObservation` make the cutting assignment and its next enabling tool visible.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `TASK_KIND_SPECS` | source-verified | `task-assignments.ts:55-130` has `forage_cut_check` and `harvest_support` but no flower-cut kind. |
| `setStandingDuty` | source-verified | `workforce.ts:296-320` accepts only `CareTask` values (livestock care), not a cutting duty. |
| `ORG_OWNER_ID` / delegation | source-verified | `delegation.ts`; `delegateWorkOrder` returns `APPROVAL_REQUIRED` past spend authority. |
| `buildObservation` | source-verified | `observe-views.ts` publishes work-order/crew views but no cut-specific assignment slice. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Assignment | `assign_task`, `manage_workforce action=roster` | registry gated | `planChore`/`setStandingDuty` write task/duty state | labor-system Night materialises due duties | task seams persist | observation duty alerts | task pay/fatigue accrual | `task-assignments.ts#TASK_KIND_SPECS`, `workforce.ts#setStandingDuty` | source-verified (no cut kind) |

## Verdict

**Not functional (cut assignment).** No flower-cut task/duty kind exists source-verified, so the crew cannot be assigned or managed as a cutting crew. No runtime probe.

## Findings raised by this stage

### F-04 — High — No standing-duty or task kind for a flower cut

`setStandingDuty` accepts only a `CareTask` (`workforce.ts:296-320`), and `TASK_KIND_SPECS` has `forage_cut_check` and generic `harvest_support` but no flower-cut kind (`task-assignments.ts:55-130`). `buildObservation` therefore cannot surface a crewed cutting duty or its next enabling tool as a cut-specific assignment.

**Fix:** Add `flower_cut_round` to the duty/task-kind catalogs and expose it through `manage_workforce action=roster` and `assign_task`.

**Positive regression:** A posted cut duty appears in observation with hours and an enabling tool.

**Negative regression:** A flower cut assignment is invisible to the duty/assignment tools; the test must fail after the fix.

## Regression scenarios

Positive: a cut duty appears in observation with hours and an enabling tool. Negative: no cut assignment is visible today; test must fail after F-04 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
