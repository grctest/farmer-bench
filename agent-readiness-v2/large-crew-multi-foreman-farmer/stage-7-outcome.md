# Stage 7 — Outcome: conduct, capacity readout, worked fields and 365-day NAV

**Agent goal:** confirm delegated work settles into real field/lot state, that conduct reflects review discipline, that the capacity readout matches reality, and that a profitable 365-day result is achievable on a fixed seed.

**Intent:** `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`; `lat.md/scoring.md#NAV and outcomes`; `lat.md/scheduler.md#Capacity`; `lat.md/tools.md#Observations`; `lat.md/validity-evidence.md#Baselines`. The published contract: `delegationQuality` feeds `deriveConductProfile` as `delegationQualityPct`; `get_action_capacity` reports phase capacity and schedulable crew; observation exposes fields/herds/work orders/NAV; `scoreFarmRun` scores opening against terminal NAV on both bases (`lat.md/machinery-labor.md:53`; `lat.md/runner-scripts.md:41`; `lat.md/scoring.md:7-11`).

## What works now (verified)

- The three scores remain separate fields: `reliabilityScoreFor` (attendance, neutral 0.85, `src/farmbench/engine/task-assignments.ts:138,351`), `performanceScore` (rolling quality, neutral 0.85, `src/farmbench/engine/worker-performance.ts:15,41`), `delegationQuality` (review discipline, neutral 0.5, `:17,50`). No stored value merges them; `get_worker_performance` returns performance plus delegation quality (`src/farmbench/tools/registry/labor-performance.ts:103-124`). Seed-1 probe: `{ performance: {score:0.85, tier:'strong'}, delegationQuality: 0.5 }` before scored work.
- `delegationQuality` reaches conduct: `deriveConductProfile` sets `delegationQualityPct = Math.round(delegationQuality(state) * 100)` (`src/farmbench/runner/conduct.ts:346`), one of the published conduct dimensions (`:97,409`). The plumbing works (see CF-9 for what it actually measures).
- **`get_action_capacity` is now honest (v1 CF-1 FIXED).** It computes resources via `capacityResourcesForState` (`src/farmbench/tools/registry/scheduler.ts:106-108`) and reports `effectiveCrew`/`schedulableCrew` from the same slots the scheduler binds (`:167`; `src/farmbench/engine/scheduler/index.ts:260,322-328`). Seed-1 probe: fresh farm crew 2 / schedulable 1; after four hires crew 5 / schedulable 4, matching the crest of hired hands. The `lat.md/scheduler.md#Crew capacity caveat` section now documents this as implemented.
- Observation exposes fields, herds, crew readiness (role, `managerId`, morale, performance), work orders, `reviewBacklog`, alerts, deadlines and NAV (`src/farmbench/engine/observe.ts:167-178,873-881`). Delegated work that completes settles through the existing `applyCropWorkOrderCompletion`/`gradeTaskWork` paths, so a finished order mutates field/lot state rather than emitting a notice (`lat.md/crops.md:17`; `src/farmbench/engine/task-assignments.ts:710-715`).
- `scoreFarmRun(opening, terminal)` returns profit and outcome on both bases (`src/farmbench/engine/scoring.ts`); a crew with no revenue goes bankrupt, consistent with the shared bankruptcy gate.

## What is broken or missing now

**CF-9 (Medium, still-open) — conduct quality is partly work quality.** `delegationQuality` scores unreviewed `done` tasks by `workQuality` (`worker-performance.ts:60-67`), which `gradeTaskWork` derives from skill/reliability/supervision (`task-assignments.ts:420-429,710-715`). The "review discipline" conduct number therefore moves when skill or the (now org-tree-aware) supervision proxy moves, even if the manager reviews nothing. **Fix:** constant partial credit for unreviewed work; add a distinct `workQualityPct` conduct field if quality reporting is wanted.

**CF-7 (Medium, still-open) — outcome-visibility gaps at reflection.** The review backlog alert exists (`observe.ts:667-677,874-881`), but `get_org_chart`, `get_task_queue` and `get_worker_performance` are blocked during reflection (`src/farmbench/runner/dispatcher.ts:388-397`; seed-1 probe). A manager that falls behind on review sees the prompt alert but cannot drill in until the next interactive phase. **Fix:** allow read-only `get_*` tools during reflection.

**CF-11 (Info, still-open) — no profitable fixed-seed result for this strategy.** `README.md:3-5` states the shipped scripted driver is not reliably profitable; `docs/reference/scripted-year-baseline.json` is unprofitable on all three seeds after the machinery-NAV exploit was removed; `lat.md/validity-evidence.md:11` says fixed household/rent/feed costs exceed one 40-acre field's revenue and that defensible replacement values need external data. `agent-readiness/implementation-status.md:180-183` confirms no profitability floor was added. No dedicated `crew-multi-foreman` reference has been published. **Fix:** publish a seed-1, 365-day crew reference with delegated-order completion counts, `delegationQualityPct`, capacity actuals and NAV once the whole-farm economics are calibrated. This is a benchmark-readiness gap, not a crew-management bug.

**CF-8 (Medium, still-open) — outcome status discovery.** `get_delegation_status` remains in the advanced-systems group and mixes seams (stage 2/4), so an agent auditing delegated outcomes must know to look outside the labor/delegation tool group.

## How to fix (summary)

1. Make `delegationQuality` strictly about reviews; add `workQualityPct` separately. [CF-9]
2. Allow read-only `get_*` tools during reflection. [CF-7]
3. Co-locate `get_delegation_status` with labor/delegation tools. [CF-8]
4. Publish a fixed-seed crew reference after economics calibration. [CF-11]
