# Prompt: The honest-advice-reader farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: `get_advice` never reveals hidden truth, even indirectly, so a published absolute error must not let an agent reconstruct the concealed value**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Advice and rumours` — how published advice sources, accuracy, bias and absolute error are surfaced without exposing hidden state.
- `lat.md/providers.md#Fidelity and perturbation` — the promise that the tool view is a perturbation of canonical hidden truth, not a copy of it.

From these documents first, understand how the world, the four-phase clock, the advice simulation contract, and the public tool surface are supposed to work, and what honest (non-leaking) advice is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent repeatedly calls `get_advice` across every published source, records the published accuracy, bias and absolute error, then tries to algebraically reconstruct each concealed truth by combining the error with later realized outcomes. It never reads canonical state directly and never treats a helper's output as a tool result. The audit is not about whether the farm is broadly profitable; it is about whether truth-withholding is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the info reads surface the published advice sources and the enabling `get_advice` tool before any request?
2. **Tool exposure** — is `get_advice` registered, routed by the dispatcher and callable from a fixed-seed `--seed 1` run?
3. **Source catalog** — trace `PUBLISHED_ADVICE_SOURCES`; is every catalogued source's hidden truth withheld before it reaches the tool layer?
4. **Observation shape** — trace `adviceObservation`; exactly which fields are published (accuracy, bias, absolute error) and which are concealed?
5. **Error reconstruction** — can a published absolute error plus a known realized value solve for the hidden truth, making the withholding cosmetic?
6. **Bias and conflict** — do the bias/conflict/quality helpers only adjust opinion, or do they leak a ground-truth value?
7. **Settlement check** — compare advice against realized state at settlement; is hidden truth ever disclosed indirectly through a notice or alert?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that no path reveals hidden truth, or is the guard leaky?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `adviceObservation` may strip the hidden-truth field yet publish an absolute error or bias from which the concealed value is algebraically recoverable. Specifically verify:

- `src/farmbench/engine/info-network.ts#adviceObservation` — find its live caller chain; does it strip hidden truth from every published field?
- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` — is every catalogued source redacted before the tool layer sees it?
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — is `get_advice` exposed, routed and settled from the sanitized observation rather than raw state?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit other information subsystems such as sensors, subscriptions, or consultations except where an advice leak directly changes them. The lens is whether honest, non-leaking advice is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/honest-advice-reader-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
