# Prompt: The adaptive strategy-switching farmer (uncertainty-driven pivots)

You are auditing FarmBench for agentic readiness under **one narrow scenario: an adaptive farmer who changes strategy mid-season** in response to weather, market, subsidy, or loss signals. Instead of committing to one tech tree, this agent starts with a base enterprise and pivots (for example crops → pollination/bees → leased acreage → hired crew → a small herd) when evidence says the original plan is failing. The purpose is to find out whether *switching* works end-to-end through the public tool surface over a full 365-day season — not whether any single strategy works in isolation.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/state-model.md` — Core and extensions, Opening scenarios, Active domains (domains activate from state presence).
- `lat.md/simulation.md` — Tick ordering, determinism, invariants; `lat.md/architecture.md` — Rulesets and comparability.
- `lat.md/tools.md` — Observations, `readiness`, `pendingInputs`, `opportunities`; `lat.md/tool-catalog.md` — `get_profit_levers`, prerequisite tool hints.
- `lat.md/scheduler.md` — Carry-over and resume, standing night automations; `lat.md/events-markets.md` — events, shocks, competitors, market rhythm.
- `lat.md/information-programs.md` — advice, sensors, programs, insurance; `lat.md/scoring.md` — NAV across bases.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an adaptive operator is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of finishing profitable. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files a whole-farm plan, runs a crop base, reads alerts/forecasts/market reports, and pivots when conditions change — registering a new enterprise seam, buying land or a herd, hiring crew, or terminating a failing line — while keeping earlier domains alive. It does not try to maximize any one tech tree; success is a positive year after switch costs.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Plan and monitor** — `record_farm_plan`, `get_farm_plan_variance`, `get_profit_levers`, `get_climate`, `manage_markets`, observation alerts and deadlines.
2. **Trigger detection** — do weather/event/shock/insurance notices actually surface in time for a mid-season decision, with named enabling tools?
3. **Pivot A: add an enterprise** — e.g. `manage_bees`/`manage_poultry`/`buy_livestock` after crops are established; does registration work mid-run and does `activeDomains` pick it up?
4. **Pivot B: acquire capacity** — `buy_land`/lease tools, `hire_worker`, `buy_machine` mid-season; do new fields enter `plant_field` and new hands enter `get_action_capacity`?
5. **Pivot C: exit or re-scope** — `cancel_work_order`/`terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`; are sunk costs and clawbacks visible before committing?
6. **Carry-over** — paused/overdue orders, `setResumeConditions`, `autoResumeDecision`; do old enterprises keep consuming nightly costs after a switch?
7. **Outcome** — multiple domains coexist in state, invariants hold each tick, NAV/cash is positive on a fixed seed, and `farmPlanVariance` reflects the changed plan.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/active-domains.ts` (`hasDomain`, `activeDomains`, `domainCapabilityMap`, `assertDomainCapabilities`), `src/farmbench/engine/state/types.ts#FarmState`/`ExtendedFarmSystems`, `src/farmbench/engine/state/invariants.ts` and per-domain invariant modules — adding seams mid-run must not break the fail-fast gate.
- `src/farmbench/engine/tick.ts` (`CANONICAL_SYSTEM_ORDER`, `runTick`) — systems are assembled once; check whether a newly activated enterprise is actually simulated or silently skipped, and that adding it never diverges the system set.
- `src/farmbench/engine/observe.ts#buildObservation` (`opportunities`, `readiness`, `pendingInputs`, alerts) and `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`, `src/farmbench/tools/registry/profit-levers.ts`, `src/farmbench/tools/registry/farm-plan.ts`.
- `src/farmbench/engine/scheduler/carry-over.ts` (`setResumeConditions`, `autoResumeDecision`, `MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`), `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/runner/dispatcher.ts` (session budget, idempotency, phase gates) — switching must not strand budget or stale idempotency keys.
- `src/farmbench/engine/run-config.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` — mixed-domain scoring and comparability under both rulesets.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not deeply audit any one enterprise's physics; the focus is whether pivots are reachable, additive, and non-destructive. Household/retirement/succession tools remain out of scope.

## 6. Deliverables

Create a new folder named `agent-readiness/adaptive-strategy-switching-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
