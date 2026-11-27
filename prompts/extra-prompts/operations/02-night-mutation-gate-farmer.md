# Prompt: The night-mutation-gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: Night blocks mutations while reads, dry runs and phase advance survive**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md#Phase clock` — the Night phase and its mutation-block semantics.
- `lat.md/tool-domains.md#Dry run` — how dry-run previews are supposed to remain side-effect free.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the Night mutation gate is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent deliberately attempts mutating, reading, dry-run and phase-advance tool calls during Night and records which are refused and which succeed. It probes aliases and batched calls to see whether a mutation can slip past the gate. The audit is not about whether the farm is broadly profitable; it is about whether the Night mutation gate is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see that the current phase is Night before choosing an action?
2. **Read survival** — do observation/read tools still return state during Night?
3. **Dry-run survival** — does `invokeDryRun` still produce a preview without mutating during Night?
4. **Phase advance** — can the agent still advance out of Night when the gate is active?
5. **Mutation block** — are ordinary mutating tools refused with a clear blocked code at the dispatcher?
6. **Alias probe** — can a mutation slip through under an aliased tool name or argument variant?
7. **Batch probe** — can a mutation slip through inside a batch that is otherwise allowed?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the gate holds, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a mutation may slip through under an alias or batch. Specifically verify:

- `src/farmbench/runner/dispatcher.ts#invokeToolCore` — is the Night phase check applied here for every tool before dispatch?
- `src/farmbench/tools/dry-run.ts#invokeDryRun` — confirm dry runs bypass the mutation gate without writing live state.
- Trace alias resolution and batch iteration to confirm each atomic call re-enters the gate rather than inheriting a one-time check.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit market or livestock tech trees except where the Night gate directly changes them. The lens is whether the Night mutation gate is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/night-mutation-gate-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
