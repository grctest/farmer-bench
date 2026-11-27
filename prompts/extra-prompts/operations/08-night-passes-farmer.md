# Prompt: The night-passes farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: standing Night rules and nightly scheduler passes execute in order**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Standing night automations` — the standing rules that run each Night.
- `lat.md/scheduler.md#Capital automation` — capital-related nightly rules and their effects.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what ordered nightly execution is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent registers standing Night rules, advances into Night, and records the order in which rules and scheduler passes fire and what each one changes. It distinguishes a real work-order proposal from a `no_execution_seam` notice. The audit is not about whether the farm is broadly profitable; it is about whether nightly execution order and effects are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see the registered standing rules and their kinds before Night?
2. **Rule kinds** — is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?
3. **Night runner** — does `runNightAutomations` fire every rule in the documented order?
4. **Tick wiring** — does `runTick` invoke the night runner at the correct phase boundary?
5. **Capital rules** — do capital automations produce real effects, not just notices?
6. **Scheduler passes** — do nightly scheduler passes run after the standing rules, in order?
7. **Notice seam** — do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that nightly execution holds, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** most rule kinds emit `no_execution_seam` notices rather than proposing work orders. Specifically verify:

- `src/farmbench/engine/automation.ts#runNightAutomations` — find its live callers and confirm ordered execution.
- `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` — confirm each kind has a live executor, not just a notice.
- `src/farmbench/engine/tick.ts#runTick` — confirm the night runner is wired at the correct phase.
- Count which rule kinds actually propose work orders versus emit advisory notices and flag advisory-only kinds.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where night automations directly change them. The lens is whether ordered nightly execution is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/night-passes-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
