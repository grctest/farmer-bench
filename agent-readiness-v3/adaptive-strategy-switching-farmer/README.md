# Adaptive strategy-switching farmer — agentic readiness audit (v3 re-analysis)

## Scope

A fresh, current-state audit of whether FarmBench supports **one narrow persona**: an AI agent that runs a full 365-day season through the public dispatcher on fixed seed `1`, starts a crop base, then **pivots mid-season** on weather / market / subsidy / loss signals — registering new enterprise seams (bees, poultry, a herd), acquiring capacity (bought/leased acreage, hired crew, machinery), and terminating or re-scoping failing lines while keeping earlier domains alive. Success is a positive year **after switch costs**, with invariants and comparability intact.

Guardrails: agentic farming operations only. Household/retirement/succession and single-enterprise physics are out of scope. This is a genuine re-analysis: findings were re-derived from current source and seed-1 dispatcher probes; the v1 and v2 folders were read for reference only and were not copied. **No source files were changed by this audit.**

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Priority docs: `lat.md/state-model.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/agent-readiness.md`.
2. Read `CHANGELOG.md` and the v1/v2 audit folders to establish the claimed baseline, then verified every claim against current source rather than trusting prior line numbers.
3. Adopted the agent's operating constraints: 4 phases/day, per-phase round budgets, non-interactive night, no live model provider (`README.md:48`).
4. Ran several fixed-seed (`1`) probes through `createRun` → `createSession` → `invokeTool` (never a provider), covering plan/monitor, trigger signals, add-enterprise, acquire-capacity, exit, resume/automation, NAV, and the invariant gate. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` / `#<symbol>`.

## Bottom line (FRESH — current code, seed 1)

The pivot loop is now **reachable, additive, tick-safe, and largely observable**. Runtime confirms `manage_bees action=establish`, `buy_livestock`, `manage_poultry action=register` (with `herdId`), `buy_land`, `create_lease`, `hire_worker`, `buy_machine`, `sell_machine`, `fire_worker`, and `set_automation` all perform real state mutation. `activeDomains` grew from `farm|livestock|machinery|storage` to include `apiary|bees`; both `buy_land` and `create_lease` materialized a plantable `F-002`; crew capacity rose 1→2 and machines 10→11; a night tick with an enabled `irrigation_timer` produced a `WO-AUTO` order and an `AUTOMATION_EXECUTED` notice. `assertStateInvariants` held after multi-domain pivots, and the tick-system set never diverged.

Post-v2 fixes that are genuinely verified: opportunity rotation to newly active domains (N1), state-aware `get_work_order_resume` and working resume tools (N2/S4), carry-over automation preservation (S3), NAV buckets for automation/sensor/water-right capital (S7 structural), lease field materialization, 10-domain dry-run previews, monotonic field/machine ids, and bootstrap profit levers.

**Two things still break the loop, one of them new and fatal:**

- **NEW CRITICAL (N3):** the advertised `record_farm_plan amend:true` path is incompatible with the invariant gate. `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1321-1343`) enforces one plan per crop year, while `recordFarmPlan` (`src/farmbench/engine/farm-plan.ts:112-145`) appends a second plan for the same year. A seed-1 probe that filed a plan, amended it, then closed the phase crashed with `TypeError: farm plan FARMPLAN-0-2 is invalid`; a single-plan control passed. The post-v2 claim that farm-plan re-baselining is fixed (`lat.md/agent-readiness.md:25`) is therefore wrong in the current tree — a pivot plan cannot survive the next tick.
- **Profitability remains unproven:** all three reference seeds finish ~$50k in the red (`docs/reference/scripted-year-baseline.json`; `README.md:3,5`), and no adaptive profitable reference exists. This needs external economic data, not a code tweak.

Smaller residuals: staged event/climate shifts are pull-only (no observation alert), `get_observation` is intentionally suppressed in reflection, `fire_worker` posts no severance, `lienSaleGuard` is absent from asset-sale tools, `pause_work_order` on a `proposed` order surfaces a harness-classified error, herd ids still use `array.length + 1`, seed-varied openings are test-only, and catalog shock multipliers >1 are dropped.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| N3 | Critical | NEW | `record_farm_plan amend:true` produces a second plan per year; `assertFarmPlanState` rejects it on the next tick (fail-fast crash). Re-baselining after a pivot is fatal. |
| S2 | High | PARTIAL (regressed) | `planId` is now honoured by variance and an `amend` branch exists, but it crashes the sim (see N3). |
| S1 | High | PARTIAL | Bootstrap/rotation levers, notice enabling tools and 60-day named deadlines FIXED; climate shifts emit nothing and event stages are pull-only, never pushed to observation. |
| S3 | High | FIXED | Carry-over now seeds from `working`; night automation effects and notices survive (runtime verified). |
| S4 | High | PARTIAL | Resume tools and `autoResumePlan` now exist/called, but night auto-resume is telemetry-only and cancel posts no sunk cost; `pause_work_order` on `proposed` yields HARNESS_ERROR. |
| S7 | High | PARTIAL | NAV buckets for automation/sensor/water-right capital FIXED and verified; profitability floor still open (external data). |
| S5 | Medium | PARTIAL | Field/machine/notice ids monotonic; herd ids still `H-${array.length+1}` with removal paths. |
| S6 | Medium | PARTIAL | Capacity, lease-field, dry-run FIXED; `fire_worker` severance and `lienSaleGuard` on asset sales still missing. |
| S8 | Medium | PARTIAL | Prerequisite wording, schemas and bootstrap levers improved; round budgets and `herdId`/`seedUnits` args still trap discovery. |
| S9 | Medium | STILL OPEN | System-set/ruleset pivot safety verified positive; seed-varied openings test-only, shock multiplier >1 dropped. |
| N1 | Medium | FIXED | `visibleProfitOpportunities` now relevance-sorts; observation rotates to newly active domains (probe verified). |
| N2 | Medium | FIXED | `get_work_order_resume` takes `workOrderId` and evaluates real order state via `autoResumeDecision` (probe verified). |
| N4 | Low | NEW | `pause_work_order` on a `proposed` order returns a harness-classified error instead of a domain rejection; blocks exercising resume tools before activation. |

Status values: **FIXED** (re-verified against current code), **STILL OPEN** (reproduced), **PARTIAL** (a sub-item is fixed while the rest remains open), **NEW** (found in this re-analysis).

## Document map

| Document | Covers |
|---|---|
| [stage-1-plan-and-monitor.md](stage-1-plan-and-monitor.md) | Plan filing/amendment, variance, levers, climate/market reads, observation alerts and deadlines |
| [stage-2-trigger-detection.md](stage-2-trigger-detection.md) | Whether weather/event/shock/subsidy/loss signals surface in time and name enabling tools |
| [stage-3-pivot-add-enterprise.md](stage-3-pivot-add-enterprise.md) | Bees, poultry, herd seams mid-run; `activeDomains` and the invariant gate |
| [stage-4-pivot-acquire-capacity.md](stage-4-pivot-acquire-capacity.md) | Land/lease, crew, machinery; new fields in `plant_field`, new hands in capacity |
| [stage-5-pivot-exit-and-rescope.md](stage-5-pivot-exit-and-rescope.md) | Cancel/terminate/fire/sell; sunk costs, clawbacks and pre-commit previews |
| [stage-6-carry-over-and-resume.md](stage-6-carry-over-and-resume.md) | Paused/overdue orders, resume-condition tools, standing night automations |
| [stage-7-outcome.md](stage-7-outcome.md) | Coexisting domains, per-tick invariants, dual-basis NAV, mixed-domain comparability |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, v1/v2 status, and exact file/symbol fixes |

## Severity legend

- **Critical** — the pivot decision loop is blind or a documented pivot action fatally breaks the run.
- **High** — pivots execute but are mis-settled, mis-scored, or blocked by a fail-fast/validation trap.
- **Medium** — discoverability, dead code, or an expensive-but-survivable trap.
- **Low** — cosmetic/edge-case error classification with a workaround.
