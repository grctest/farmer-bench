# 07 — Worker safety and illness

**Stage verdict: pass (scope: hired hands; owner personal health is out of scope).**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Injury roll | `rollInjury` (`labor-system.ts:246-306`) at Night for employed hands with hoursWorked >= 6; uses fatigue, PPE factor, certification, heat | source-verified |
| Severe injury | `serious = !certified && fatigue > 60`, 4 days vs 2 (`labor-system.ts:260-265`) | source-verified |
| Illness roll | `rollWorkerIllness` (`labor-system.ts:345-377`), 0.003 daily risk, 2–4 day absence | source-verified |
| Unavailability gates assignment | `workerAvailable` (`labor.ts:518-528`) excludes `injury`, `illness`, `timeOffDays > 0`, `fatigue >= 90`; used by `operatorQualifiedForOperation` (`scheduler/index.ts:309`), `assign_task` (`registry/labor.ts:1180-1200`), `delegateWorkOrder` via callback | source-verified |
| Queued work preserved / reassignment | active order pauses with `operator_exhausted` on injury/illness (`scheduler/index.ts:872-899`); `delegate_work_order` and `resume_work_order` rebind to another qualified hand; `resume_work_order` rejects unavailable operator (`registry/scheduler.ts:1370-1395`) | source-verified |
| PPE affects worker risk | `ppeStatus(state).factor` feeds `ergonomicInjuryRate` / `safetyIncidentRate` (`labor-system.ts:261-264`); activation gates PPE for hires (`registry-work-order-activation.ts:566-598`) | source-verified |
| Recovery | `daysRemaining` decrements each Night and clears at 0 (`labor-system.ts:749-768`); `workerAvailable` reads absence | source-verified |
| Illness notice | `WORKER_ILLNESS` notice: "reassign scheduled work" (`labor-system.ts:908-916`); crew readiness exposes `injury`/`illness` (`observe-views.ts:7237-7238`) | source-verified |
| Owner has no injury/illness | `advanceOwnerWellbeing` does not model owner injury/illness; scoped out | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `get_worker_exposure`, `assign_task`, `delegate_work_order` | `TOOL_REGISTRY` |
| Reachable | yes — Night rolls; readouts | `labor-system.ts:246,345` |
| Executed | yes — absence persisted; scheduler pauses active orders | `scheduler/index.ts:872` |
| Effective | yes — unavailable hands cannot bind; PPE changes risk | source-verified |
| Observable | yes — `crewReadiness` injury/illness; `WORKER_ILLNESS` notice | `observe-views.ts:7237` |
| Settled / durable | yes — `WorkerState.injury/illness`, bounded `< 1..4` | `invariants-foundation.ts:406-443` |
| Repeatable | not re-probed | — |

## Gaps

- **F-12 (Low):** `rollInjury`, `rollWorkerIllness` are module-private while docs cite them
  as source symbols.
