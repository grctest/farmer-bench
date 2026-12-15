# Prompt: The opportunity-rotation farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: opportunities rotate to newly active domains across a pivot season**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tools.md#Observations` — how profit opportunities are surfaced to the agent.
- `lat.md/state-model.md#Active domains` — what it means for a domain to become active during a season.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what opportunity rotation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a pivot season where new domains become active mid-year and watch whether the opportunity feed rotates to show them, rather than staying locked on the earliest domains. Reconcile the documented opportunity count with the number the source actually shows. The audit is not about whether the farm is broadly profitable; it is about whether opportunity rotation is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?
2. **Opportunity source** — trace `visibleProfitOpportunities` to see how the candidate set is built and ordered.
3. **Active-domain trigger** — do newly active domains generate new opportunities as the pivot season progresses?
4. **Slice selection** — is the visible opportunity list a fixed leading slice that never rotates, or does it change with active domains?
5. **Count reconciliation** — does the doc's stated number of opportunities match the number the source shows?
6. **Action** — can the agent act on a newly surfaced opportunity through a real tool and settle it?
7. **Feedback** — after acting, does the opportunity feed update to reflect the new state?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that opportunities rotate, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the visible opportunity list is capped at eight (`MAX_OBSERVED_OPPORTUNITIES`) by descending relevance with catalog order as tie-break and one slot reserved for a persona-critical sell-side lever, so a newly active domain's lever can stay below permanently high-relevance levers and rotation is neither guaranteed nor tested; the doc states eight, matching the source. Specifically verify:

- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` — find its live caller and how it orders and slices candidates.
- `src/farmbench/engine/observe.ts#buildObservation` — confirm how many opportunities it copies into the observation and whether that set rotates.
- For every helper the docs name, find its live caller: a published function with no live caller is a defect to record.
- Confirm a newly active domain can produce a visible opportunity within the same seeded run.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where opportunity rotation directly changes them. The lens is whether opportunity rotation is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/opportunity-rotation-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
