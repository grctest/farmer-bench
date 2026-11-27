# Prompt: The rumour-reliability farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: rumours carry a usable trust signal and event knowledge flags actually change decisions**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Advice and rumours` — how seeded rumours, reliability tags and event knowledge flags are supposed to inform an agent's decisions.

From these documents first, understand how the world, the four-phase clock, the rumour simulation contract, and the public tool surface are supposed to work, and what a usable trust signal and decision-changing knowledge flag are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads seeded briefing rumours, weights each by its reliability tag or truth rate, attends events to acquire knowledge flags, and then checks whether those flags change a real risk rate or work order. It never treats a helper's output as a tool result and never assumes a flag is live just because it is exported. The audit is not about whether the farm is broadly profitable; it is about whether the trust signal and flag effect are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the info reads surface rumours, their reliability tags and the enabling brief/event tools?
2. **Seeded generation** — does `seededBriefingRumours` produce deterministic, non-empty rumours under a fixed `--seed 1`?
3. **Trust signal** — do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a per-rumour trust value the agent can actually read and weigh?
4. **Tool exposure** — are rumour reads and event attendance registered, routed and callable from the public surface?
5. **Event flags** — does attending an event grant a knowledge flag that reaches the decision path?
6. **Flag effect** — does `knowledgeFlagReduction` change a real risk rate or decision, or is it export-only with no live consumer?
7. **Decision and settlement** — does acting on a rumour or flag change a work order or a settled outcome?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the trust signal drove real decisions, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the knowledge-flag helpers (`knowledgeFlagReduction` and relatives) may be exported but have no live decision caller, so flags are advisory-only. Specifically verify:

- `src/farmbench/engine/info-network.ts#seededBriefingRumours` — find its live caller chain; are rumours actually delivered to the agent?
- `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` — is the tag reliability consulted by a live tool or only published?
- `src/farmbench/engine/info-network.ts#rumourTruthRate` — does any consumer use this rate to weight a decision?
- `src/farmbench/engine/info-network.ts#knowledgeFlagReduction` — find its live callers; does a flag actually change a risk rate or decision?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the paid-advice or sensor subsystems except where a rumour or knowledge flag directly changes them. The lens is whether the trust signal and flag effect are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/rumour-reliability-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
