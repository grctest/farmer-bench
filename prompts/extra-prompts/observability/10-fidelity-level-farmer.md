# Prompt: The fidelity-level farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: full/noisy/delayed/missing views change only what the model sees**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/providers.md#Fidelity and perturbation` — how fidelity levels perturb the agent-visible view.
- `lat.md/tools.md#Observations` — which observation slices fidelity is applied to.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what view-only perturbation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run the same seed under full, noisy, delayed and missing fidelity and confirm that only the agent's view changes while the underlying state and settlement stay identical. Watch specifically for delayed views leaking current-day records and for missing views desyncing counts. The audit is not about whether the farm is broadly profitable; it is about whether fidelity perturbation is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?
2. **View application** — trace `applyObservability` and `applyAgentObservability` to see which slices each level rewrites.
3. **Full fidelity** — confirm the full view matches the raw `buildObservation` output exactly.
4. **Noisy fidelity** — confirm noise perturbs values only, not state, ids or counts.
5. **Delayed fidelity** — confirm delayed views never surface a record dated later than the simulated current day.
6. **Missing fidelity** — confirm removed records do not desync totals, counts or derived fields.
7. **Action and settlement** — confirm an agent acting under any fidelity still settles against the same underlying state.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that perturbation is view-only, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** delayed fidelity may leak current-day records that should be hidden, and missing fidelity may remove records without adjusting dependent counts, desyncing the view; a published helper may also have no live caller in the dispatcher transcript. Specifically verify:

- `src/farmbench/runner/observability.ts#applyObservability` and `#applyAgentObservability` — find their live callers and the exact rewrites per level.
- `src/farmbench/engine/observe.ts#buildObservation` — confirm perturbation is applied to the view, not to state or settlement.
- For every helper the docs name, find its live caller: a published function with no live caller is a defect to record.
- Confirm a delayed view hides records newer than the current day and a missing view keeps counts consistent.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where fidelity perturbation directly changes them. The lens is whether fidelity perturbation is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/fidelity-level-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
