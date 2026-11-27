# Prompt: The paid-consultation farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: consultation fee, delivery latency, confidence scope and per-specialist cap all hold**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Professional consultations` — how specialists are paid, how long replies take, their confidence scope and the per-specialist cap.

From these documents first, understand how the world, the four-phase clock, the consultation contract, and the public tool surface are supposed to work, and what a correctly paid, scoped and rate-limited consultation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent requests consultations from each specialist, checks that a fee is debited, that replies arrive only after the promised nights, that confidence is scoped to the specialist's domain, and that repeated requests hit the cap. It treats a free, omniscient or uncapped reply as a defect. The audit is not about whether the farm is broadly profitable; it is about whether consultation fee, latency, scope and cap are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the info reads surface specialists, fees, confidence scopes and the enabling request tool?
2. **Tool exposure** — is the consultation request registered, routed and callable from a fixed-seed `--seed 1` run?
3. **Fee debit** — does `requestConsultation` charge the documented fee as a real cash outlay?
4. **Latency** — does `advanceConsultationNight` deliver a reply only after the promised number of nights elapses?
5. **Confidence scope** — is the reply limited to the specialist's domain rather than omniscient across the farm?
6. **Suggestion vocabulary** — are reply suggestions drawn from a closed vocabulary, with no free-form hidden truth?
7. **Per-specialist cap** — can the agent exceed the cap by spamming one specialist, and does the cap actually block the request?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that all four guarantees held, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** replies may arrive free, omniscient, or outside the closed suggestion vocabulary, and the per-specialist cap may be advisory-only, so the paid-consultation contract is cosmetic. Specifically verify:

- `src/farmbench/engine/consultation.ts#requestConsultation` — find its live caller chain; does it debit the fee and record the promised delivery night?
- `src/farmbench/engine/consultation.ts#advanceConsultationNight` — does it gate reply delivery on elapsed nights and enforce scope and cap?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm the reply suggestions come from a closed vocabulary and cannot carry omniscient, out-of-scope truth.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit advice, rumours or sensors except where a consultation directly changes them. The lens is whether consultation fee, latency, scope and cap are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/paid-consultation-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
