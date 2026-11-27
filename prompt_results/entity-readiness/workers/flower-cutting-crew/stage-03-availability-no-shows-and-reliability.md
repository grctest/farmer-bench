# Stage 3: Availability, no-shows and reliability

## Claim under audit

Verify `workerAvailable`, `noShowProbFor` and `reliabilityScoreFor` run on real state and change whether a cut happens.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `workerAvailable` | source-verified | `labor.ts` + `workforce.ts` + `scheduler/index.ts` consume the real fatigue cutoff; `registry-work-order-activation.ts` uses it at booking. |
| `noShowProbFor` / `reliabilityScoreFor` | source-verified | `task-assignments.ts:409-426,493,882,964` — attendance probability is derived from persisted seams and feeds task outcomes. |
| `crewHint` | source-verified | `buildObservation` names `hire_worker` when no hands are employed (`machinery-labor.md:31`). |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Availability | work-order activation | registry/domain gated | `workerAvailable` gate before binding | scheduler activation | worker fatigue/reliability seams | crewHint + availability readback | none | `labor.ts#workerAvailable`, `task-assignments.ts#noShowProbFor` | source-verified |

## Verdict

**Partially functional (availability).** Worker attendance mechanics are live source-verified, but they are not cut-specific and a no-show cannot be observed for a flower cut because no cut task kind exists (F-04). No runtime probe.

## Findings raised by this stage

### F-04 — High — No standing-duty or task kind for a flower cut

`setStandingDuty` accepts only a `CareTask` (`workforce.ts:296-320`), and `TASK_KIND_SPECS` has `forage_cut_check` and generic `harvest_support` but no flower-cut kind (`task-assignments.ts:55-130`). `buildObservation` therefore cannot surface a crewed cutting duty or its next enabling tool as a cut-specific assignment.

**Fix:** Add `flower_cut_round` to the duty/task-kind catalogs and expose it through `manage_workforce action=roster` and `assign_task`.

**Positive regression:** A posted cut duty appears in observation with hours and an enabling tool.

**Negative regression:** A flower cut assignment is invisible to the duty/assignment tools; the test must fail after the fix.

## Regression scenarios

Positive: an unreliable/no-show cutter blocks the cut with a next activation path. Negative: a no-show cutter still completes the cut; test must fail after F-04 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
