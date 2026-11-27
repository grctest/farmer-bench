# Prompt: The seam-ordering farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: same-tick producers run before consumers in the canonical order**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md#Tick ordering` — the canonical system order and the producer-before-consumer guarantee within a tick.
- `lat.md/architecture.md#Rulesets and comparability` — why a fixed system order is required for deterministic, comparable seasons.
- `lat.md/simulation.md#Determinism` — how ordering fixes the seed-dependent outcome of a tick.
- `lat.md/scheduler.md#Scheduling loop` — where the scheduler consumes state that earlier systems must have produced.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what same-tick producers running before consumers is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent drives the four phases and observes state that crosses system boundaries in a single tick, especially agronomy outputs (such as trafficability) that scheduling is supposed to read. It fixes a seed, replays the season and checks for ordering-sensitive drift. The audit is not about whether the farm is broadly profitable; it is about whether canonical producer-before-consumer ordering is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface the cross-system state (trafficability, field readiness) the agent relies on before and after a tick?
2. **Canonical order** — trace `CANONICAL_SYSTEM_ORDER`; does it place producer systems (agronomy) before consumer systems (scheduler)?
3. **Tick driver** — trace `runTick`; does it actually execute systems in that canonical order on every phase?
4. **Producer system** — trace `createAgronomySystem`; confirm it writes the state (for example trafficability) that the scheduler consumes in the same tick.
5. **Consumer system** — trace `runScheduler`; confirm it reads the freshly produced state rather than the previous tick's value.
6. **Same-tick dependency** — construct a case where agronomy changes trafficability and verify the scheduler sees the new value in that same tick.
7. **Determinism replay** — replay with the same fixed seed and confirm ordering produces identical results across runs.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that producers precede consumers, or is the ordering cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the scheduler may read trafficability before the agronomy system writes it in the same tick, so the producer-before-consumer guarantee is violated and consumers act on stale state. Specifically verify:

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` — is this the list the live tick actually iterates, and does it put agronomy before scheduler?
- `src/farmbench/engine/tick.ts#runTick` — find its live callers; does it honor the canonical order on every phase rather than a different order?
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — does this producer write trafficability into state in the tick the scheduler consumes it?
- `src/farmbench/engine/scheduler/index.ts#runScheduler` — does the consumer read the freshly written trafficability or a stale prior value?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the cross-system state and enabling tools at the right point in the phase?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees (for example marketing or home life) except where system ordering directly changes them. The lens is whether canonical producer-before-consumer ordering is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
