# Verification - shared-scheduler arbiter farmer

## Fixed setup

- Project: `/workspace/farmer-bench`, current working tree.
- Ruleset: forced `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: canonical `standard`.
- Seed and horizon for any future probe: `--seed 1`, 365 days / 1,460 ticks.
- Runtime: **not re-probed**. No app, dispatcher probe, model provider or test
  suite was run.

## Verified (source-verified)

| Claim | Evidence |
|---|---|
| `sortWorkOrders` comparator: priority, due, createdTick, id | `src/farmbench/engine/scheduler/work-orders.ts:1494-1510` |
| Enterprise round-robin within a priority band | `work-orders.ts:1512-1556` |
| `sortWorkOrders` live callers | `scheduler/index.ts:764`, `:1648`, `:1683`, `:1786`; `carry-over.ts:511`; `tools/registry/scheduler.ts:592` |
| `selectNextQueuedOrder` shares the comparator | `work-orders.ts:1689-1716`; live at `scheduler/index.ts:1228` |
| 40-tick starvation bypass | `work-orders.ts:1681-1688`, `:1689-1697` |
| `preemptForHigherPriority` reachable from a live tick | `scheduler/index.ts:1296` -> `preemptQueuedOrder` `:1567-1601` -> `work-orders.ts:1606-1647` |
| `runScheduler` is the live scheduler system | `scheduler/index.ts:679`, `:2216-2260`, `:2452`; registered in `systems.ts:171-185` |
| `enterpriseId` defaults to field id and is never supplied | `work-orders.ts:608`; six `createWorkOrder` callers; grep under `tools/` |
| Priority defaults to 0 and is never supplied at creation | `work-orders.ts:630` |
| Priority writers: reorder tool and overdue bump | `tools/registry/scheduler.ts:539-580`; `scheduler/index.ts:2348-2355`; cap `carry-over.ts:123` |
| Overdue auto-cancel | `carry-over.ts:114`, `:571` |
| Farm plan writes no work orders | `src/farmbench/engine/farm-plan.ts`; `tools/registry/farm-plan.ts:17-68`; `lat.md/runner-scripts.md:79` |

## Not verified

- A full 365-day multi-enterprise season, per-enterprise dispatch counts or max
  waits (needs a dispatcher probe).
- That a deliberately starved enterprise dispatches within 40 ticks at runtime.
- End-of-year NAV attribution to scheduling.
- Any behavior of `preemptQueuedOrder` in a real contention episode.

## Queries used

```
rg "sortWorkOrders|selectNextQueuedOrder|preemptForHigherPriority|preemptQueuedOrder|runScheduler" src tests
rg "enterpriseId" src/farmbench/engine src/farmbench/tools
rg "priority" src/farmbench/engine/scheduler src/farmbench/tools/registry/scheduler.ts
rg "createWorkOrder\(" src/farmbench
rg "STARVATION_WAIT_TICKS|OVERDUE_BUMP_CAP|OVERDUE_AUTO_CANCEL_DAYS" src tests
rg "workOrders" src/farmbench/engine/farm-plan.ts
```
