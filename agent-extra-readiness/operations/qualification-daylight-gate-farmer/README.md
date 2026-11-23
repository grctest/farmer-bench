# Qualification-daylight-gate farmer — readiness audit index

Scope: one narrow systems lens — **do qualification, fatigue and daylight gating actually decide which operators bind and settle work orders?** The audit adopts a seed-1 agent that hires/swaps operators, overworks one to fatigue, schedules at daylight edges, and checks that only qualified, rested, daylight operators bind and that the next eligible order is not skipped. It does **not** audit broad profitability, nutrient/market/livestock tech trees, the farmer's home life, or post-death succession.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with `bun`. The workspace default `bun` on `PATH` is broken, so every command was prefixed with `export PATH="/workspace/.tools:$PATH"` (Bun 1.4.4). Every probe used the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-14`. No live model provider was invoked. No file under `src/`, `tests/`, `lat.md/`, or any pre-existing code was edited. Some probes stage a worker/clock state through the published engine shapes, but every state mutation reported here runs through `invokeTool` on the public dispatcher. Probe scripts and their compact `--seed 1` outputs are in [probes/](probes/).

Environment verification and probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Env check | `bun run farmbench smoke --seed 1` | exit 0, `smoke_completed`, `phasesAdvanced: 4` |
| Orientation | `bun probes/probe-01-orientation.ts` | `readiness.crew` exposes skill/fatigue/certs/`spendLimitCents`/`qualifiedOperations`; `date.daylightHours: 11`; all 9 gate tools provider-visible; skill-0.3 no-cert `W-1` qualified for **20 ops incl. till/plant/harvest** |
| Qualification | `bun probes/probe-02-qualification.ts` | `start_work_order till` + `activate_work_order` with skill-0.3 no-cert `W-1` → **`OK` / `active`**; spray → `NOT_CERTIFIED`; haul → `INSUFFICIENT_SKILL`; `delegate_work_order` → `OK` |
| Fatigue | `bun probes/probe-03-fatigue.ts` | at fatigue 95: `activate_work_order` → `OPERATOR_EXHAUSTED`; `workerAvailable=false` but `operatorQualifiedForOperation=true`; `delegate_work_order` → `OK` (fatigued hand bound); already-bound active order **0%→100% complete in one tick** |
| Daylight | `bun probes/probe-04-daylight.ts` | day 1 `fieldHours`: morning 5.5 / evening 0.5 / **night 0**; day 172 evening 1.76; `operatorQualifiedForOperation(W-1,till)` **true at night**; evening `activate_work_order` → `OK/active` |
| Queue selection | `bun probes/probe-05-queue.ts` | `selectNextQueuedOrder` order `B-P2 → A-P1-old → C-P1-new`; with owner injured (no spray-certified hand), high-priority spray stays `queued`, lower-priority till dispatches to `W-1`; `operatorQualifiedForOperation(W-owner, spray/haul/till)` all **true** |
| Wiring + year | `bun probes/probe-06-year.ts` | `scheduler` in `CANONICAL_SYSTEM_ORDER` and `standardSystemNames`; 365 days / 1460 ticks, 1 till order `complete` bound to `W-owner`, terminal hash `579ce584…` |
| No-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash: 8a648f99…`, `navCents: 19359296` |

Probe artifacts were kept small: six scripts and seven compact outputs (≤3 KB each) under [probes/](probes/).

## Stage documents

1. [Orientation](01-orientation.md) — does the agent see operator skill, authority, fatigue and daylight before binding?
2. [Qualification gate](02-qualification-gate.md) — does `operatorQualifiedForOperation` gate binding by skill and authority?
3. [Fatigue gate](03-fatigue-gate.md) — does an over-fatigued operator fail the binding gate rather than bind anyway?
4. [Daylight gate](04-daylight-gate.md) — are only operators inside daylight hours considered for binding?
5. [Queue selection](05-queue-selection.md) — does `selectNextQueuedOrder` pick the next eligible order instead of skipping it?
6. [System wiring](06-system-wiring.md) — does `createSchedulerSystem` wire these gates into the live scheduling pass?
7. [Negative probe](07-negative-probe.md) — assign an unqualified or fatigued operator; does the order stay queued, not bound?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `runScheduler`'s active-order loop never rechecks fatigue: a worker at fatigue 95 bound to an active till order runs it 0%→100% complete in one tick (`scheduler/index.ts:334-381`; probe out-03).
2. **High** — `operatorQualifiedForOperation` has no skill/specialty floor for 20 of 22 operations: a skill-0.3, no-certificate hand binds till/plant/harvest, so the published `WORKER_SPECIALTIES` floors are advisory (`scheduler/index.ts:181-222`; probe out-02).
3. **Medium** — `delegate_work_order` binds an over-fatigued operator with no fatigue check (`delegation.ts:438-498`), and the owner is reported as qualified for every operation including spray (`scheduler/index.ts:189-194`).

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus the root `README.md`. Primary anchors: `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Work orders`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`, `lat.md/machinery-labor.md#Labor`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/core-primitives.md#Calendar`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/simulation.md#Tick ordering`, `lat.md/agent-readiness.md#V2 re-analysis (current implemented state)`.
