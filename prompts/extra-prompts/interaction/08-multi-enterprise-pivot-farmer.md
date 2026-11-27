# Prompt: The multi-enterprise pivot farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a seeded pivot into livestock, bees, machinery and land grows active domains without changing the tick-system set or invalidating the farm plan**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` — how a whole-farm plan is recorded and re-baselined across a season.
- `lat.md/state-model.md#Active domains` — how activating an enterprise changes the active-domain and capability set.
- `lat.md/simulation.md#Tick ordering` — the contract that the tick-system set stays fixed across a pivot.

From these documents first, understand how the world, the four-phase clock, the domain-activation contract and the public tool surface are supposed to work, and what a safe multi-enterprise pivot is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Record a whole-farm plan, then drive a mid-season pivot through concrete purchases — `buy_livestock`, `manage_bees` establish, `buy_machine` and `buy_land` — under a fixed-seed `--seed 1` dispatcher probe, then record a revised plan and check that active domains grew, the tick-system set is unchanged and the new plan is queryable. The audit is not about whether the farm is broadly profitable; it is about whether a real-tool pivot is live, valid and correctly re-baselined.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the active domains, capabilities and current farm plan before the pivot?
2. **Plan baseline** — trace `recordFarmPlan`; does the first whole-farm plan persist as a real, queryable baseline?
3. **Pivot via real tools** — use `buy_livestock`, `manage_bees` establish, `buy_machine` and `buy_land`; confirm each tool is routed and mutates state.
4. **Domain growth** — trace `activeDomains` and `domainCapabilityMap`; do the livestock, bee, machinery and land domains and capabilities actually appear?
5. **System-set invariance** — trace `assertSameSystemSet`; confirm the pivot does not change the tick-system set.
6. **State validity** — confirm the post-pivot state still passes invariant checks with no partial fields.
7. **Re-baselining** — record a second same-year plan after the pivot; does it supersede the first as the queryable baseline?
8. **Evidence and settlement** — does the fixed-seed probe show domain growth, a fixed system set and a clean re-baseline at settlement, or is the pivot cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** there is no generic enterprise-activation tool, so the audit is whether concrete purchases grow `activeDomains` and `domainCapabilityMap` while `assertSameSystemSet` holds the tick-system set fixed and `recordFarmPlan` re-baselines cleanly. Specifically verify:

- `src/farmbench/engine/active-domains.ts#activeDomains` — find its live caller chain; do the concrete purchases actually extend the active-domain set in live state?
- `src/farmbench/engine/active-domains.ts#domainCapabilityMap` — do newly active domains get their capability entries registered for live validation?
- `src/farmbench/engine/tick.ts#assertSameSystemSet` — is it invoked so a pivot cannot silently change the tick-system set?
- `src/farmbench/engine/farm-plan.ts#recordFarmPlan` — find its live callers; does a second same-year plan re-baseline correctly after the pivot?
- For every helper the docs name, find its live callers: a published function with no `live caller` is a defect to record.
- Observation check: does the agent's status view surface active domains, capabilities and the current farm plan plus the concrete `buy_livestock`/`manage_bees`/`buy_machine`/`buy_land` tools before and after the pivot?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not assume a generic enterprise-activation tool exists; drive pivots only through concrete tools. Do not audit unrelated tech trees except where a pivot directly changes them. The lens is whether domain growth, system-set invariance and plan re-baselining are live and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/multi-enterprise-pivot-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
