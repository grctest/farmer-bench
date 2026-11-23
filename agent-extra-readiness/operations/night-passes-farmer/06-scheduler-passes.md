# Stage 6 — Scheduler passes

## Question

Do nightly scheduler passes run after the standing rules, in order, and do they settle real work?

## Intended contract (docs)

`lat.md/scheduler.md#Standing night automations` (line 49) says `runNightAutomations` applies enabled rules "after the scheduler pass" and that `irrigation_timer` proposes a work order. `lat.md/scheduler.md#Scheduling loop` and `#Carry-over and resume` (lines 31–41) say `createSchedulerSystem` is the tick entry point, gates crop completion, enforces qualification/truck-slot/fatigue rules, and advances pause/overdue/resume state. `lat.md/finance-night.md` (lines 3–5) says Night settlement is a fixed sequence of subsystems whose order is hash order. `lat.md/simulation.md#Tick ordering` fixes scheduler at position 3 and finance at 13.

## What works

- Within the scheduler tick system the ordering is: **rules first, then scheduler passes**. `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run` calls `runNightAutomations` at `:989-996`, converts executions to notices at `:998-1013`, runs carry-over/pause/overdue/auto-resume at `:1014-1125`, then `runScheduler` at `:1140-1146`, then posts fuel/wear at `:1148-1191` and settles work-order completion at `:1192-1271`. A rule-proposed `irrigate_run` order therefore exists before the dispatch pass sees the queue.
- Carry-over is real and bounded: `AUTO_CANCEL_PAUSED_DAYS`, overdue bump cap, `cancelWorkOrder`, and `autoResumePlan` all run on the night tick (`scheduler/index.ts:1024-1107`).
- `runScheduler` genuinely advances queued work and posts costs (`:1140-1191`); completion hooks call `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` (`:1204-1269`).
- Later night passes run in a separate, explicit order: `finance-system.ts:98-123` executes the 23+ settlement passes in fixed sequence (community complaints → lifecycles → household → insurance → payroll → tax → leases → transfers → compliance → lending → consultation/manure/market-rhythm/strip-trials). `--seed 1` P3 probe confirms scheduler (index 3) precedes finance (index 13) in `CANONICAL_SYSTEM_ORDER`, and P2's `auto_feeder` effect posted ledger/inventory state that the finance pass then settled on without invariant failure (365-day P3 run: 0 failures).
- `--seed 1` P2 probe: the proposed `WO-AUTO` order stayed `proposed` (it needs activation), so the scheduler correctly did **not** silently run or charge it.

## What is broken or missing for an AI agent

- **The documented phrase "after the scheduler pass" does not match the code.** The rule runner is invoked at the *start* of the scheduler system, before `runScheduler` (`:991` vs `:1140`). It is only "after the scheduler pass" if that phrase means the previous day's dispatch; the docs should say "before the Night dispatch, inside the scheduler tick system".
- **There is no single ordered pass list exposed to the agent.** Rule execution, infrastructure/succession/power (`automation.ts:66-69,281`), scheduler carry-over, `runNightDomainPasses` (`labor-system.ts:537,598,943`), and finance settlement (`finance-system.ts:98-123`) each run in their own system. The agent can only infer ordering from notice arrival order, and carries no tool to ask "what runs at Night?".
- The `AUTOMATION_EXECUTED` notice is stamped with `phase: completedClock.phase` (`scheduler/index.ts:1007`), which is `night`, so notices are correctly dated — but the effect notices from `applyAssetEffect` use the runner's `clock`, which is also the night clock; consistent.

## Fix

1. Correct `lat.md/scheduler.md#Standing night automations` to say the rules run *before* the Night dispatch within the scheduler system, and that finance settlement runs later in the tick.
2. Publish the ordered night-pass list through a read-only tool or observation field (e.g. `get_night_schedule`) built from a single constant shared by the scheduler, labor, and finance composers, so agents can verify order without reading source.
3. Keep the `phase: 'night'` notice stamping; add the originating pass name to each notice code/data so the notice stream alone can reconstruct the sequence.

## Evidence citations

`--seed 1` P3 `tickTrace.canonicalSystemOrder` / `schedulerIndex` / `financeIndex` / `phases`, `yearEvidence.endDayFailures:0`; P2 `irrigation.autoWorkOrders` (status `proposed`), `capital.assetCondition`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run:981-1273` (call sites 991, 1014, 1140, 1192); `src/farmbench/engine/finance-system.ts:98-123`; `src/farmbench/engine/labor-system.ts:537,598,943`; `lat.md/scheduler.md#Standing night automations:49`.
