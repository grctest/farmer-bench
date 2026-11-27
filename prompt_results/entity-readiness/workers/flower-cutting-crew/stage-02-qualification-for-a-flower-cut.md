# Stage 2: Qualification for a flower cut

## Claim under audit

Verify a flower-cut operation maps to a cutting specialty and `operatorQualifiedForOperation` refuses an unqualified worker.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `SPECIALTY_FOR_OPERATION` | source-verified | `scheduler/index.ts:234-254` maps spray/till/plant/.../milking; no cut operation. |
| `WORK_ORDER_OPERATIONS` | source-verified | `scheduler/work-orders.ts:16-45` has no `flower_cut` value. |
| `operatorQualifiedForOperation` | source-verified | `scheduler/index.ts:270-350`; unmapped operations keep only the ordinary field-work skill floor, so a random hand can bind a cut. |
| `workerSkillFactor` | source-verified | `workforce.ts:1114-1132` prices skill/fatigue into value; consumed by `crop-completion.ts:1363`. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Qualification | work-order activation tool | registry gated | unmapped cut passes generic skill floor | scheduler work-order pass | work-order operator binding | `operatorQualifiedForOperation` readback | none | `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation` | source-verified (absent mapping) |

## Verdict

**Not functional (qualification).** No cut-specific specialty gate exists source-verified; a cut is graded as generic field work. No runtime probe.

## Findings raised by this stage

### F-02 — High — No flower-cutting specialty or operation mapping

`WORKER_SPECIALTIES` contains only `milker`, `stockperson`, `machine_operator`, `spray_hand` (`workforce.ts:29-34`); `SPECIALTY_FOR_OPERATION` maps no flower-cut operation (`scheduler/index.ts:234-254`) and `WORK_ORDER_OPERATIONS` has no flower-cut value (`scheduler/work-orders.ts:16-45`). `operatorQualifiedForOperation` therefore grades a cut as an unmapped field operation, so an unspecialized hand can bind it while a genuine cutter cannot be distinguished.

**Fix:** Add `flower_cutter` to `WORKER_SPECIALTIES` with a published `minSkill`; add `flower_cut` to `WORK_ORDER_OPERATIONS` and map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION`.

**Positive regression:** A worker with `flower_cutter` binds a cut; a random hand is refused `UNQUALIFIED_OPERATOR`.

**Negative regression:** Any worker binds a cut without a specialty; the test must fail after the fix.

### F-06 — Low — Flower cut completion uses generic observation bandwidth rather than crew hours

`applyFlowerHarvestCompletion` consumes `workerSkillFactor(state, order.operatorId)` (`crop-completion.ts:1358-1365`) so fatigue/skill change bunch value, but `workerSkillFactor` is a value multiplier (`workforce.ts:1114-1132`), not a booking of hours. The cut therefore has a quality consequence without an hours consequence.

**Fix:** After F-01 lands, derive `workerSkillFactor` for cut value from the same per-cut hours used by `dailyLaborCycle`.

**Positive regression:** A fatigued crew slows the cut and lowers value through one shared hours source.

**Negative regression:** Fatigue changes value but not booked hours; the test must fail after the fix.

## Regression scenarios

Positive: an unqualified hand is refused with `UNQUALIFIED_OPERATOR`. Negative: bind a random hand to a cut and expect success today (the finding).

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
