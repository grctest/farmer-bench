# Prompt: The activated-domain invariants farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: invariants, opportunities and night automations stay correct when the real optional domains activate**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/invariants.md#Invariant hub` — the fail-fast hub and its per-domain validators.
- `lat.md/state-model.md#Active domains` — the set of real optional domains and how activation is recorded.
- `lat.md/tools.md#Observations` — how observation tools and available tools are derived from state.
- `lat.md/scheduler.md#Standing night automations` — the night automations that run each tick across domains.

From these documents first, understand how the world, the four-phase clock, the domain-coverage contract and the public tool surface are supposed to work, and what full coverage of newly active domains by validators, opportunities and automations is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Using a fixed-seed `--seed 1` dispatcher probe, activate only real optional domains — farm, livestock, apiary, bees, machinery, storage, manure and aquaculture — then check for each newly active domain whether a validator, a visible opportunity and a night effect exist, or whether the domain is stored but invisible to the agent and to the clock. Keep this a domain-conditional coverage audit, not a generic invariant or observation audit. The audit is not about whether the farm is broadly profitable; it is about whether optional-domain coverage is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the active-domain set, each domain's opportunity entries and enabling tools before the agent acts?
2. **Domain activation** — activate each real optional domain through its concrete tools and confirm it appears in `activeDomains` and in observations.
3. **Invariant coverage** — trace `assertStateInvariants`; does it validate the newly active domain instead of skipping validators registered only for the initial set?
4. **Opportunity coverage** — trace `visibleProfitOpportunities`; do opportunities for the new domain appear and refresh in observations?
5. **Automation coverage** — trace `runNightAutomations`; do standing night automations operate on the new domain on a live tick?
6. **Per-domain seam matrix** — for farm, livestock, apiary, bees, machinery, storage, manure and aquaculture, record which have a validator, an opportunity and a night effect.
7. **Invisible-domain check** — flag any active domain that is stored in state but has no validator, no opportunity or no night effect.
8. **Evidence and settlement** — does the fixed-seed probe show each active domain validated, offered and automated at settlement, or is coverage cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** some real optional domains, once active, may have no validator, no opportunity and no night effect, so the domain is stored in state but invisible — the audit is domain-conditional coverage, using only real domains. Specifically verify:

- `src/farmbench/engine/active-domains.ts#activeDomains` — find its live caller chain; which real domains can actually become active on the live path?
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — find its live callers; does it include validators for each newly active real domain?
- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` — is the opportunity slice recomputed after activation, or frozen from session creation?
- `src/farmbench/engine/automation.ts#runNightAutomations` — do night automations cover each newly active real domain on a live tick?
- For every helper the docs name, find its live callers: a published function with no `live caller` is a defect to record.
- Observation check: does the agent's status view surface the active-domain set, per-domain opportunity entries and night-effect status so an invisible domain can be detected?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Use only the real domains (farm, livestock, apiary, bees, machinery, storage, manure, aquaculture); do not invent domains such as energy or protected cultivation. Do not re-audit generic invariant or observability failure modes; focus on coverage that is conditional on a domain being active. The lens is whether validator, opportunity and automation coverage is live and correct per domain.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/activated-domain-invariants-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
