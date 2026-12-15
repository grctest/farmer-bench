# Prompt: The irrigation-winterisation farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: irrigation winterisation and frozen pipes** whose edge is closing out the system before the deadline so a cold snap cannot burst pipes. The purpose is to find out whether this narrower winterisation tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Irrigation hazards, frost, and winterisation close-out.
- `lat.md/weather.md` — Cold snaps and freezing conditions.
- `lat.md/machinery-labor.md` — Service actions, costs, and upkeep.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — irrigation and water tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, frost and winterisation deadlines, work orders, and the public tool surface are supposed to work, and what a winterised irrigation operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this freeze-safe farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks the winterisation deadline and status, services the pivot before the freeze, and deals with burst pipes and repair costs when it misses. It does not chase crop marketing, livestock, or energy — irrigation protection is the whole edge, and this audit specifically tests whether missed close-out plus a cold snap really bursts pipes or only issues a notice.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see irrigation-system presence, winterisation status, and the deadline?
2. **Deadline** — `WINTERISATION_DEADLINE_DAY`, `winterisationStatus`; is the close-out window tracked and enforced?
3. **Close-out action** — `servicePivot`; can the agent actually winterise and mutate the system state?
4. **Cold snap** — agronomy coldSnap wiring, `burstPipeOutcome`; does a freeze burst an un-winterised system?
5. **Repair cost** — `BURST_PIPE_REPAIR_COST_CENTS`; is the repair really charged and settled?
6. **Recovery** — does the system work again after repair, or stay broken for the season?
7. **Profit** — does a fixed-seed 365-day year reward timely close-out and punish neglect, or is winterisation cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/water-rights.ts#` (`WINTERISATION_DEADLINE_DAY`, `winterisationStatus`) — is the deadline real and status tracked?
- `src/farmbench/engine/water-rights.ts#` (`burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS`) — does a burst actually happen and cost money?
- `src/farmbench/engine/water-rights.ts#hasIrrigationSystem` — is the system gating correct?
- `src/farmbench/engine/agronomy-field-weather.ts` (and `src/farmbench/engine/agronomy-charges.ts`) — is coldSnap wiring present so the freeze triggers the burst?
- `src/farmbench/engine/water-operations.ts#servicePivot`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — is the close-out action exposed and observable?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit water-rights allocation, crop irrigation scheduling, or marketing except where a winterisation decision directly changes them. The lens is whether irrigation winterisation and burst pipes are live and consequential, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#weatherYearFor`.
- Relevant changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/tools/registry/water-operations.ts`.
- Resolved since the matching audit: stale profitability prose and untyped `burstUntilDay` are resolved; deterministic Night burst and priced close-out remain.
- Remaining high-priority caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer/findings-and-fixes.md`.
