# Prompt: The observability-fidelity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: fidelity levels edit only the prompt view and never canonical state or tool payloads**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/providers.md#Fidelity and perturbation` — how fidelity perturbs only the prompt view, not canonical state.
- `lat.md/tools.md#Observations` — how observations and tool payloads are built and what fidelity may touch.

From these documents first, understand how the world, the four-phase clock, the observability contract, and the public tool surface are supposed to work, and what a view-only fidelity level is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent runs the same fixed seed at each fidelity level, compares the prompt views, and then checks that identical tool calls mutate identical canonical state at every level. It treats any fidelity value that leaks into a tool payload, alert or settled value as a defect. The audit is not about whether the farm is broadly profitable; it is about whether fidelity is view-only, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Canonical baseline** — capture canonical state for a fixed `--seed 1` before any fidelity transformation is applied.
2. **Prompt view** — does `applyObservability` change only the prompt view and leave canonical state untouched?
3. **Observation build** — is `buildObservation` derived from canonical state with fidelity applied only at the presentation layer?
4. **Tool payloads** — do tool results and payloads carry the same values at every fidelity level?
5. **Alerts** — do alerts leak fidelity-derived values or hidden canonical truth?
6. **Round trip** — does an identical tool call at low fidelity mutate exactly the same canonical state as at high fidelity?
7. **Settlement** — do cash, NAV and outcomes match across fidelity levels for the same seed and actions?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that fidelity is view-only, or does it leak into state?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** fidelity may leak into tool payloads or alerts, so the view-only promise is violated even though the prompt text looks correct. Specifically verify:

- `src/farmbench/runner/observability.ts#applyObservability` — find its live caller chain; does it mutate only the prompt view?
- `src/farmbench/engine/observe.ts#buildObservation` — is fidelity applied after observation is built, never into canonical state?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm no fidelity-derived value reaches a tool payload, alert or settled field.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit adapter-specific prompt formatting or retry telemetry except where a fidelity level directly changes them. The lens is whether fidelity is view-only, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/observability-fidelity-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
