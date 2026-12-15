# Prompt: The observation-surface farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every actionable Observation slice appears on a seeded run**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/tools.md#Observations` — what the public observation tool promises to expose each phase.
- `lat.md/runner-internals.md#Observation and result caching` — how the agent-visible slice is assembled and cached.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what an actionable, complete observation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Each phase, read the observation and cross-check it against the underlying state: herd and crew readiness, pending inputs, cash flow and active domains must be visible and must name a tool that can act on them. Do not assume a state field is reachable just because it exists. The audit is not about whether the farm is broadly profitable; it is about whether the observation surface is complete, live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — is the observe tool registered, routed by the dispatcher and callable from a fixed-seed run?
2. **Slice inventory** — enumerate every `Observation` field and compare it to the actionable state fields that exist in `FarmState`.
3. **Readiness visibility** — do herd and crew readiness values reach the observation, or stay only in state?
4. **Pending inputs and cash flow** — are pending inputs and cash-flow facts surfaced where the agent can react to them?
5. **Domain slices** — do all active domains have an observation slice, or do some never appear?
6. **Enabling tools** — does each actionable slice name the tool that can act on it before the agent decides?
7. **Caching** — does `cachedObservation` return a fresh slice each phase, or can a stale snapshot hide a changed decision?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that every actionable slice appears, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** readiness, `pendingInputs`, `cashFlow` and `domains` do reach the observation, but the herd-care readiness row collapses every due reason into one minimum due day (unknown reasons default to today) and projects only `beddingAgeDays`, so the agent is told a chore is due without being able to tell which reason is due when. Specifically verify:

- `src/farmbench/engine/observe.ts#buildObservation` — enumerate which state fields it actually copies into the observation.
- `src/farmbench/engine/observe.ts#Observation` — list every field and whether it carries actionable data and an enabling tool.
- `src/farmbench/engine/observe.ts#cachedObservation` — check cache keys and invalidation for stale reuse across phases.
- For every helper the docs name, find its live caller: a published function with no live caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the observation surface directly changes them. The lens is whether observation completeness is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/observation-surface-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
