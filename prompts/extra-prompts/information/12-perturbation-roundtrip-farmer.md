# Prompt: The perturbation-roundtrip farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: under renamed-tool/label perturbation, translated calls still mutate the same canonical state**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/providers.md#Fidelity and perturbation` — perturbation rewrites names and field labels while translating calls back to canonical form.
- `lat.md/validity.md#Independent verifiers` — gates recompute evidence with independent verifiers rather than trusting a reported result.

From these documents first, understand how the world, the four-phase clock, the perturbation/translation contract, and the public tool surface are supposed to work, and what a lossless call round trip is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run the `run` CLI twice at `--seed 1`, once with `--perturbation baseline` and once with `--perturbation renamed`, then compare canonical state with `get_field_status`, `get_work_orders` and `get_observation`. Treat any difference in the compared run as a translation defect. The audit is not about whether the farm is broadly profitable; it is about whether perturbed calls round-trip to the same canonical mutation, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Perturbation contract** — does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?
2. **Renamed tool list** — does `perturbedToolList` give the model consistent renamed names for the phase's tools?
3. **Call translation** — does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly?
4. **Dispatcher execution** — does the canonical call reach `invokeTool` and mutate real farm state?
5. **Round trip** — at `--seed 1`, do baseline and `renamed` produce identical state transitions?
6. **Verifier** — does an independent verifier recompute roots and fail closed on a canonical mismatch between profiles?
7. **Settlement** — do cash, NAV and outcomes match across all perturbation profiles?
8. **Evidence and settlement** — does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a translated call targets the wrong tool or field, silently changing the compared run. Specifically verify:

- `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` — trace its live caller chain (in `src/farmbench/providers/prompt.ts#buildDayPrompt`); does it touch prompt text only?
- `src/farmbench/runner/perturbation.ts#perturbedToolList` — find its live callers; is the rename map consistent and reversible against the canonical registry?
- `src/farmbench/runner/perturbation.ts#translatePerturbedCall` — trace its live caller in `src/farmbench/providers/session.ts#runProviderDay`; are tool name and argument fields restored exactly?
- `src/farmbench/validity/gates.ts#ValidityVerifiers` — does independent recomputation catch a canonical-state discrepancy between baseline and `renamed` profiles instead of trusting the label?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Probe `bun run src/farmbench/cli.ts run --seed 1 --perturbation renamed` against `--perturbation baseline` and diff canonical hashes; any renamed-only field name in state is a defect.
- `get_field_status`, `get_work_orders` and `get_observation` must report the same canonical field and work-order state after the renamed run as after baseline; the perturbed tool name must never appear in state or alerts.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit adapter-specific transport, retries, or token accounting except where a perturbation profile directly changes the call that reaches state. The lens is whether translated calls round-trip to identical canonical state.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/perturbation-roundtrip-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
