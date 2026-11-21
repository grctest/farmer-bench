# Adaptive strategy-switching farmer — agentic readiness audit (v2 re-analysis)

## Scope

A focused, current-state audit of whether FarmBench supports **one narrow persona**: an AI agent that runs a full 365-day season through the public dispatcher on a fixed seed (`1`), starts a crop base, then **pivots mid-season** when weather / market / subsidy / loss signals arrive — registering new enterprise seams (bees, poultry, a herd), acquiring capacity (bought/leased acreage, hired crew, machinery), and terminating failing lines — while keeping earlier domains alive. Success is a positive year **after switch costs**, with invariants and comparability intact. Scope guardrails: agentic farming operations only; household/retirement/succession and single-enterprise physics are out of scope.

This is a genuine re-analysis. The v1 folder (`agent-readiness/adaptive-strategy-switching-farmer/`) was read for reference only; every finding below was re-derived from the current source and seed-1 dispatcher probes. **No source files were changed by this audit.**

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Priority docs: `lat.md/state-model.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/agent-readiness.md`.
2. Read `agent-readiness/implementation-status.md` (7 fix passes) and `CHANGELOG.md` to establish the current baseline, then verified claims against code rather than trusting v1 line numbers.
3. Adopted the agent's operating constraints: 4 phases/day, per-phase round budgets (morning 5 / afternoon 4 / evening 4 / night 0), night non-interactive, no live model provider (`README.md:48`).
4. Ran fixed-seed (`1`) probes through `createRun` → `createSession` → `invokeTool` (no provider) covering plan, monitor, add-enterprise, acquire-capacity, exit, carry-over, outcome, plus a focused night-automation probe. Citations are `lat.md/<file>#<Section>` and `src/<path>:<line>` / `#<symbol>`.

## Bottom line (FRESH — current code, seed 1)

The pivot loop is **reachable, additive and tick-safe at the state layer**. Runtime seed-1 probes confirm `manage_bees action=establish`, `buy_livestock`, `hire_worker`, `buy_machine`, `buy_land`, `fire_worker` and `sell_machine` all perform real state mutations. `activeDomains` grew from `farm|livestock|machinery|storage` to `farm|livestock|apiary|bees|machinery|storage`; bought land produced a plantable `F-002`; the scheduler's capacity picture rose from 10 to 11 machines, confirming that capacity now follows the live fleet. Adding seams never diverged the tick-system set and no invariant threw.

It is **still not agent-ready as a reliable profitable adaptive benchmark**, because four structural gaps survive the fix passes:

- A pivot plan cannot be re-filed, so `farmPlanVariance` never re-baselines after a switch.
- `autoResumeDecision` and its resume gates remain dead public helpers with no tool and no engine caller; cancellation/recourse settles nothing.
- Standing night automations are silently discarded by the night carry-over pass (runtime-confirmed: an enabled `irrigation_timer` produced zero proposed orders and zero execution notices).
- Automation/sensor capital is debited from cash but valued at 0¢ in NAV, and no fixed seed shows a profitable year after switch costs (seed-1 opening NAV 27,486,000¢; NAV after one pivot day 25,978,592¢).

One of the four items highlighted in `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` is genuinely fixed: observations now publish up to four opportunity objects with `id`, `tool`, `label` and `requires`. The other three remain open (verified in current source below).

## Cross-check of `lat.md/agent-readiness.md#Adaptive strategy-switching farmer`

| Documented item | Current status | Evidence |
|---|---|---|
| `buildObservation` now publishes up to four opportunities with labels/prerequisites | **FIXED** | `src/farmbench/engine/observe.ts:841-848` (slice of 4, maps `id/tool/label/requires`); `src/farmbench/engine/profit-opportunities.ts:15-142` (21 levers, each with `label`/`requires`); probe returned four rich objects. See NEW finding N1 for a residual discoverability gap. |
| `recordFarmPlan` forbids re-filing a plan for the year | **STILL OPEN** | `src/farmbench/engine/farm-plan.ts:104-106` returns `PRECONDITION_FAILED`; probe re-file on day 1 returned `PRECONDITION_FAILED`. |
| `autoResumeDecision` never called by night scheduler; resume gates have no tool | **STILL OPEN** | `src/farmbench/engine/scheduler/carry-over.ts:330-395`; callers are only `public/engine.ts:309-310` exports; `tools/registry/scheduler.ts` exposes no set/clear-resume tool. |
| `scoreFarmRun` collects no NAV bucket for automation or sensor capital | **STILL OPEN** | `src/farmbench/engine/scoring.ts:98-155` (12 buckets, no automation/sensors) and `:249-261` haircuts; `automation-assets.ts:225-249` debits cash with no value field. |

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| S1 | Critical | **PARTIAL (FIXED core, rest open)** | Observation now gives 4 labelled opportunities (fixed), but pivot acquisition levers are absent, staged event warnings are dead code, climate shifts emit nothing, and notices remain backward-looking. |
| S2 | High | **STILL OPEN** | `record_farm_plan` permits one immutable plan/year; variance cannot re-baseline and `planId` is ignored. |
| S3 | High | **STILL OPEN (runtime-confirmed)** | Night carry-over overwrites `automation.state`, discarding proposed orders, asset wear and execution notices; standing automations are no-ops by default. |
| S4 | High | **STILL OPEN** | Resume-condition gates and `autoResumeDecision` are unreachable; cancellation/recourse settles no sunk cost. |
| S5 | Medium | **PARTIAL (notices FIXED, entities open)** | Notice ids are deduplicated, but entity ids still use `array.length + 1` and can collide after a sell/re-buy pivot. |
| S6 | Medium | **PARTIAL (capacity FIXED, rest open)** | Machine/crew capacity now follows live state; leases still create no plantable field, and exit/lease tools expose no dry-run or lien/severance settlement. |
| S7 | High | **STILL OPEN** | No NAV bucket for automation/sensor capital; no profitable fixed-seed adaptive reference exists. |
| S8 | Medium | **PARTIAL** | Tool-surface hygiene and fallback schemas fixed; required args and tight round budgets still hide the bootstrap chain. |
| S9 | Medium | **STILL OPEN (positive core verified)** | System-set/ruleset pivot safety holds; seed-varied openings remain test-only and the shock multiplier >1 is dropped. |
| N1 | Medium | **NEW (still open)** | The `opportunities` top-4 slice never rotates to newly active domains — after pivoting to bees/herd/land/crew the observation still shows the same four generic levers. |
| N2 | Medium | **NEW (still open)** | `get_work_order_resume` is caller-trusting: it computes `allowed` from caller-supplied `pausedKind`/`windowOpen` rather than the order's real state/resume gates. |

## Runtime evidence (seed 1, dispatcher, no provider)

- **Plan/monitor:** `record_farm_plan` OK; re-file → `PRECONDITION_FAILED`; `get_farm_plan_variance` OK; `opportunities` = four objects (`crop`, `value_added_line`, `direct_sale`, `perennial`) each with `tool`/`label`/`requires`.
- **Add enterprise:** `manage_bees establish` → colony `B-001`; `buy_livestock layer 10` → herd `H-001`; `activeDomains` gained `apiary|bees`.
- **Acquire capacity:** `hire_worker role=field` → `W-1`; `buy_machine utility_tractor_75` → `M-11`; `buy_land crp_ready_strip_35` → field `F-002`; `get_action_capacity` machines `10 → 11`.
- **Exit:** `fire_worker` → `employed:false` with no severance line; `sell_machine` → proceeds `2,022,000¢` (commission `63,000¢`, transport `15,000¢`). No pre-commit cost preview was available for any exit tool.
- **Outcome:** opening NAV `27,486,000¢` (holding); after one pivot day, terminal NAV `25,978,592¢` (holding). `extendedSystems` had no `automationAssets` and no `sensors` by default.
- **Automation probe:** an enabled `irrigation_timer` rule (`triggerPct:100`, amount 6) produced **0** `WO-AUTO` work orders and **0** `AUTOMATION_EXECUTED`/`NOTICE-AUTO` notices after the night tick.

## Document map

| Document | Covers |
|---|---|
| [stage-1-plan-and-monitor.md](stage-1-plan-and-monitor.md) | Plan, levers, climate/market reads, observation alerts and deadlines |
| [stage-2-trigger-detection.md](stage-2-trigger-detection.md) | Whether weather/event/shock/subsidy/loss signals surface in time with enabling tools |
| [stage-3-pivot-add-enterprise.md](stage-3-pivot-add-enterprise.md) | Bees, poultry, herd seams registered mid-run; `activeDomains` and invariant gate |
| [stage-4-pivot-acquire-capacity.md](stage-4-pivot-acquire-capacity.md) | Land/lease, crew, machinery; new fields in `plant_field`, new hands in capacity |
| [stage-5-pivot-exit-and-rescope.md](stage-5-pivot-exit-and-rescope.md) | Cancel/terminate/fire/sell; sunk costs, clawbacks and previews |
| [stage-6-carry-over-and-resume.md](stage-6-carry-over-and-resume.md) | Paused/overdue orders, resume conditions, standing night automations |
| [stage-7-outcome.md](stage-7-outcome.md) | Coexisting domains, invariants, dual-basis NAV, mixed-domain comparability |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, v1 statuses and exact file/symbol fixes |

## Severity legend

- **Critical** — the pivot decision loop is blind or a documented pivot action is unusable.
- **High** — pivots execute but are mis-settled, mis-scored, or blocked by a fail-fast/validation trap.
- **Medium** — discoverability, dead code, or an expensive-but-survivable trap.

Status values: **FIXED** (re-verified against current code), **STILL OPEN** (reproduced in current code), **PARTIAL** (a sub-item is fixed while the rest remains open), **NEW** (found in this re-analysis).
