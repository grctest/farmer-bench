# Prompt: The fairness-knob-pinning farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: fairness evidence pins every knob that changes what a model sees**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/design-decisions.md#Evidence over claims` — why fairness must be proven by pinned evidence rather than asserted in prose.
- `lat.md/validity.md` — the publication gates and verifier expectations that consume fairness evidence.

From these documents first, understand how the world, the four-phase clock, the relevant validity contract, and the public tool surface are supposed to work, and what fairness knob pinning is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, enumerate every knob that changes the model's observation, then try to publish with one fairness evidence section deliberately missing. You do not fabricate fairness attestations or supply a model provider. The audit is not about whether the farm is broadly profitable; it is about whether fairness knob pinning is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the design rationale; does the agent see which knobs alter what a model observes and which evidence pins them?
2. **Knob inventory** — enumerate every knob that changes observations (prices, rules, catalog, calibration) from a `--seed 1` run.
3. **Evidence assembly** — is each fairness-relevant knob backed by a pinned evidence section, or left implicit?
4. **Fairness evidence shape** — trace the fairness evidence record; does it enumerate knobs with exact pinned values?
5. **Coverage check** — compare every observing knob to the evidence sections; is any knob unpinned?
6. **Missing-section probe** — drop one evidence section and check whether publication fails closed.
7. **Publication attempt** — try to publish the incomplete evidence through the public tool surface; is it withheld?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that fairness is pinned, or is the record advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** every evidence section is optional yet publication should fail closed on a missing section. Specifically verify:

- `src/farmbench/validity/gates.ts#FairnessModelEvidence` — is this record required and does it pin every knob that changes observations?
- `src/farmbench/validity/gates.ts#ValidityEvidence` — are its evidence sections optional in type only, with a fail-closed check elsewhere?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm a missing evidence section produces a failing gate, not a warning.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where fairness knob pinning directly changes them. The lens is whether fairness knob pinning is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
