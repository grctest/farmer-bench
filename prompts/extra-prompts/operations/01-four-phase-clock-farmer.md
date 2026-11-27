# Prompt: The four-phase-clock farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a crop year advances exactly 1460 ticks in canonical system order**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/core-primitives.md#Calendar` — the tick and crop-year base units and how they convert.
- `lat.md/simulation.md#Phase clock` — the four phases, their windows, and how ticks advance them.
- `lat.md/architecture.md#Rulesets and comparability` — deterministic rulesets that make fixed-seed runs comparable.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what a 1460-tick canonical crop year is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent steps the clock with day advance and multi-day sleep, counts ticks at each phase boundary, and reconciles the observed phase order against the documented windows. It treats any skipped or double-counted phase commit as a clock defect, not a harmless quirk. The audit is not about whether the farm is broadly profitable; it is about whether the exact-tick canonical clock is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observations expose the current tick, phase, and crop-year progress before the agent advances time?
2. **Tick base** — does `TICKS_PER_CROP_YEAR` equal 1460 and is it the value the engine actually steps by?
3. **Phase windows** — are `PHASE_WINDOWS` boundaries enforced so a phase begins and ends at the documented tick?
4. **Canonical order** — is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick?
5. **Phase commit** — does each boundary settle its work exactly once as the clock crosses it?
6. **Multi-day sleep** — does an advance that spans several days still trigger each intervening phase commit?
7. **Comparability** — do two `--seed 1` years produce identical tick/phase traces under the ruleset?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that 1460 canonical ticks hold, or is the count cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** multi-day sleep may skip a phase commit. Specifically verify:

- `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` — is 1460 the constant the runtime steps by?
- `src/farmbench/engine/clock.ts#PHASE_WINDOWS` — find every live caller that enforces these windows.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` — is this order actually iterated on each tick?
- Trace the multi-day sleep/advance path through the dispatcher and confirm it does not jump past a phase commit.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop nutrient or market tech trees except where the clock directly changes their timing. The lens is whether the exact-tick canonical clock is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
