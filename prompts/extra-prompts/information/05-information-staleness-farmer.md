# Prompt: The information-staleness farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: stale advice, imagery and letters are flagged before expiry, with an enabling tool that refreshes them**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Information dating` — how advice, imagery and letters are dated and expire across the season clock.
- `lat.md/crops.md#Precision imagery and decision support` — how imagery freshness alerts and refresh actions are supposed to guide the agent.

From these documents first, understand how the world, the four-phase clock, the information-dating contract, and the public tool surface are supposed to work, and what pre-expiry flagging with an enabling tool is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent lets advice, imagery and letters age, watches for pre-expiry alerts, and follows the named enabling tool to refresh each stale item before acting on it. It treats an alert that appears only after expiry, or one naming no usable tool, as a defect. The audit is not about whether the farm is broadly profitable; it is about whether staleness flagging is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools?
2. **Dating primitives** — do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock?
3. **Expiry check** — does `infoNotExpired` gate whether a record is still usable, and is it consulted live?
4. **Pre-expiry imagery alerts** — does `imageryAlerts` fire before expiry rather than only after a record is stale?
5. **Enabling tool** — does each alert name a callable tool that refreshes or replaces the stale item under `--seed 1`?
6. **Advice and letters** — are advice and letters dated and flagged on the same schedule as imagery?
7. **Decision effect** — does refreshing a stale item change a work order or settled outcome?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that pre-expiry flagging protected decisions, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** staleness alerts may name no enabling tool, or `infoNotExpired` may only be consulted after a record has already expired, so the warning cannot change a decision. Specifically verify:

- `src/farmbench/engine/info-state.ts#infoNotExpired` — find its live caller chain; is expiry checked before a record is used?
- `src/farmbench/engine/info-state.ts#addInfoDays` — is it used when advice, imagery and letters are created?
- `src/farmbench/engine/info-state.ts#offsetInfoDays` — is it used when signals are dated relative to the current phase?
- `src/farmbench/engine/imagery.ts#imageryAlerts` — do alerts fire pre-expiry and name a callable enabling tool?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit sensor or subscription subsystems except where a stale record directly changes them. The lens is whether pre-expiry staleness flagging is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/information-staleness-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
