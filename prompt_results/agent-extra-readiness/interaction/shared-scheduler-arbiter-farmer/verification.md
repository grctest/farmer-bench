# Verification

Verification performed on 2026-12-29 against the current `src/`, `lat.md/`, `tests/` and `docs/reference/` tree. Source tracing is combined with short fixed-seed (`--seed 1`) dispatcher and engine probes.

## Limitations

- **No full 365-day live dispatcher year was executed.** A simulated day takes roughly 10 s or more in this environment, so a full 1,460-tick season was out of scope. Year-scale evidence is limited to the committed seed-1 artifact `docs/reference/scripted-year-baseline.json` and source tracing.
- **No live LLM provider was invoked** (per the prompt). Probes use the public tool surface via `createSession`/`invokeTool` and the deterministic engine helpers directly.
- Probes ran on the seed `'1'` starting state; the shipped starting state has only field `F-001` and no herd, so multi-enterprise probes stamp an explicit `enterpriseId` on synthetic work orders or use `herd_work` where noted.

## Source symbol anchors (with live-caller chain)

| Anchor | File | Exported | Live caller chain (source) |
|---|---|---|---|
| `sortWorkOrders` | `src/farmbench/engine/scheduler/work-orders.ts:1595` | yes | `selectNextQueuedOrder` (work-orders.ts:1780) ← `runScheduler` (scheduler/index.ts:1256); also `runScheduler` active/resume loops (index.ts:745, 1757, 1792, 1894) and `sortPausedOrdersForResume` (carry-over.ts:517) |
| `preemptForHigherPriority` | `src/farmbench/engine/scheduler/work-orders.ts:1682` | yes | `preemptQueuedOrder` (scheduler/index.ts:1716) ← `runScheduler` dispatch loop (index.ts:1324) |
| `selectNextQueuedOrder` | `src/farmbench/engine/scheduler/work-orders.ts:1767` | yes | `runScheduler` queued dispatch loop (scheduler/index.ts:1256) |
| `runScheduler` | `src/farmbench/engine/scheduler/index.ts:662` | yes | `createSchedulerSystem` (index.ts:2299) ← `createStandardSystems` (`src/farmbench/engine/systems.ts:240`) ← phase tick (`end_phase`/`end_day` dispatcher) |
| `preemptQueuedOrder` | `src/farmbench/engine/scheduler/index.ts:1647` | yes | `runScheduler` (index.ts:1324) |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | yes | `get_observation` handler (`src/farmbench/tools/registry/observe.ts:350`), `delegation.ts:123`, `observe.ts:1079` |
| `recordFarmPlan` | `src/farmbench/engine/farm-plan.ts:94` | yes | `record_farm_plan` tool (`src/farmbench/tools/registry/farm-plan.ts`); no scheduler caller |
| `STARVATION_WAIT_TICKS` | `src/farmbench/engine/scheduler/work-orders.ts:1758` | yes | `selectNextQueuedOrder` (1767) and `observe-views.ts:7400` |
| `activateOperationWorkOrder` | `src/farmbench/tools/registry-work-order-activation.ts:143` | yes | `activate_work_order` tool (`src/farmbench/tools/registry/scheduler.ts:393`) and `activateCropWorkOrderCore` (`registry-work-orders.ts:2888`) |

No zero-caller symbols were found among the helpers named by the prompt or by the scheduler docs.

## `lat.md` references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/scheduler.md#Scheduling loop` | yes | claims deterministic `sortWorkOrders` dispatch and preemption |
| `lat.md/runner-scripts.md#Whole-farm planning and budgeting` | yes | describes the plan as an agent-authored financial record before tools |
| `lat.md/scheduler.md#Carry-over and resume` | yes | overdue bump (`OVERDUE_BUMP_CAP = 7`) and auto-cancel (`21` days) |
| `lat.md/state-model.md#Active domains` | yes | enterprise activation from state presence |
| `lat.md/web-client.md:1238` | yes | "priority queue with fairness notes" |

Note: `lat.md/scheduler.md` does not mention the starvation escape (`STARVATION_WAIT_TICKS`) or the `fairness` observation block; both are code-level contracts only.

## Probes executed (seed 1)

### 1. `sortWorkOrders` priority + enterprise round-robin

```
sort: WO-HI(p9,F-001) WO-A1(p0,F-001) WO-B1(p0,H-001) WO-A2(p0,F-001) WO-B2(p0,H-001)
```

Result: priority descending; equal-priority orders interleave across `enterpriseId`, then fall back to due day / created tick / id. `source-verified` + `probe-verified (seed 1)`.

### 2. `selectNextQueuedOrder` starvation escape

```
select at tick 39: WO-HI2 | at tick 40: WO-LOW threshold: 40
```

Result: at 39 ticks the priority-9 order is chosen; at 40 ticks the priority-0 order (`WO-LOW`, created tick 0) is chosen, so the escape fires in isolation. `probe-verified (seed 1)`.

### 3. Preemption through the live dispatch loop

State: one active priority-0 `till` order on `chisel_plow_12ft` (40 acres) plus one queued priority-10 `till` order; two machines, one crew.

```
after preemption tick: WO-LOWA status=queued reason="preempted by higher-priority order WO-HIGH (day 0:1)" progress=35%; WO-HIGH status=active
```

Result: `runScheduler` → `preemptQueuedOrder` → `preemptForHigherPriority` displaced the active lower-priority holder. `probe-verified (seed 1)`.

### 4. Priority dispatch ordering

Two queued `till` orders: `WO-LOW` priority 0, `WO-HI` priority 9. `runScheduler` ticks:

```
t=0 WO-LOW:queued:0:0% WO-HI:active:9:0%
t=1 WO-LOW:active:0:0% WO-HI:complete:9:100%
t=2 WO-LOW:active:0:67% WO-HI:complete:9:100%
t=4 WO-LOW:complete:0:100% WO-HI:complete:9:100%
```

Result: higher priority dispatches and completes first, then the lower-priority order runs to completion. `probe-verified (seed 1)`.

### 5. Starvation under steady higher-priority arrivals (the defect)

State: `WO-LOW` priority 0 created tick 0; a fresh priority-9 order is queued every tick; one crew/one machine slot.

```
after 60 ticks with steady high-priority arrivals:
WO-LOW status= queued progress= 0.0% maxObservedProgress= 0.0%
queued count= 16
```

Result: despite `selectNextQueuedOrder` returning `WO-LOW` at tick 40+, the live loop activates `WO-LOW` and then, in the same tick, allows the next queued higher-priority order to preempt it (`preemptForHigherPriority` ignores queue age). `WO-LOW` never reaches the start of a tick in `active`, so it never progresses. `probe-verified (seed 1)`.

### 6. Public observation / priority / enterprise / plan intake

```
configure: OK
start1: OK WO-001
start2: OK WO-002
activate1: OK active
activate2: MACHINE_BUSY
obs: [{"id":"WO-001","status":"active","priority":0,"enterpriseId":"F-001","domain":"crop"},
      {"id":"WO-002","status":"proposed","priority":0,"enterpriseId":"F-001","domain":"crop"}]
reorder: OK priority=5
record_farm_plan: OK workOrders: 0
plan status: OK hasPlans: 1
observation workOrders: 0
```

Result: `get_observation` exposes priority/enterprise/domain; `reorder_work_order` sets priority; `record_farm_plan` does not create work orders; `activate_work_order` returns `MACHINE_BUSY` for a bound machine and leaves the order `proposed`. `probe-verified (seed 1)`.

### 7. `fairness` block for a queued order

`buildObservation` on a queued order at tick 45:

```json
{"id":"WO-Q","status":"queued","priority":4,"enterpriseId":"H-001","domain":"crop",
 "fairness":{"waitTicks":45,"waitDays":11,"starvationWaitTicks":40,"longestWaiting":true}}
```

Result: queue age, threshold and longest-waiting flag are observable before dispatch. `probe-verified (seed 1)`.

## Committed seed-1 artifact (`artifact-verified`)

`docs/reference/scripted-year-baseline.json` seed 1 attempt:

- `outcome: completed`
- `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`
- `harvestedCropLots: 0`
- `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`

It exercises the dispatcher-driven scripted year and is deterministic, but it carries no per-enterprise queue/fairness trace, so it cannot by itself evidence enterprise progress or starvation behaviour.

## Summary

- Source anchors checked: 9, missing: 0, zero-caller: 0.
- Probes executed: 7 (all seed `'1'`).
- Confirmed working: priority sort, preemption, selection, dispatch, observation of priority/enterprise/fairness, priority reorder.
- Confirmed broken/missing: starvation escape defeated by same-tick preemption; no plan → queue intake; crop `enterpriseId` defaults to field id; generic `activate_work_order` refuses instead of queueing on a bound resource.
- Not verified: full 365-day multi-enterprise dispatcher run (documented limitation above).

## Post-implementation verification (2026-12-31)

All commands below were run in `/workspace/farmer-bench` against the current tree.

| # | Command | Result |
|---|---|---|
| 1 | `bun test tests/unit/engine/shared-scheduler-arbiter.test.ts` | **pass** — 6/6 (starvation protection, preemption guard, telemetry, `start_work_order` args, `activate_work_order` queueing, observation fairness) |
| 2 | `bun test tests/unit/runner/field-tool-matrix.test.ts -t "tillage proposes"` | **pass** — 1/1 (updated queue-on-busy expectation) |
| 3 | `bun test tests/unit/entity-readiness/equipment-row-hoe.test.ts -t "RH-008"` | **pass** — 2/2 (updated queue-on-busy expectation) |
| 4 | `bun test tests/unit/engine/p1-enterprise-arbitration.test.ts` | 9 pass, 1 unrelated failure (contractor market week count, pre-existing) |
| 5 | `bun run /tmp/probe-starvation-fixed.ts` | **pass** — `{"threshold":40,"lowStatus":"complete","lowProgressPct":100,"starvedNotice":true,"starvationPromoted":3,"promotedByEnterprise":{"crop":1,"livestock":2}}` |
| 6 | `bunx biome check --write <17 touched files>` | **pass** — 0 errors (pre-existing lint warnings only); one duplicate `auctionSettlement` import in `observe-views.ts` from a concurrent edit was removed to restore parsing |
| 7 | `bunx tsc -p /tmp/tsconfig.sched.json` (scoped to touched files) | **pass** — exit 0 |
| 8 | `bunx lat check` | 279 pre-existing errors (unrelated test-file anchors/anchor length); grep for `shared-scheduler`, `scheduler.md`, `runner-scripts.md`, `carry-over`, `work-orders` shows no error introduced by these changes |
| 9 | `bun scripts/check-ignored-args.ts` | no `start_work_order` entry (new args classified honoured); 21 pre-existing unrelated silent-ignore entries |
| 10 | `bun run types` (full repo) | **environment-limited** — killed at 180 s; scoped `tsc` (#7) passed |

Notes:

- A seed-1 probe showed the low-priority order now completes at 100% under a priority-9 arrival every tick (previously `queued` at 0% after 60 ticks).
- `docs/reference/scripted-year-baseline.json` was not regenerated; see `findings-and-fixes.md` F7 for the staleness/comparability note.
- The full 365-day multi-enterprise dispatcher year remains unrun (same environment limitation as the original audit).
