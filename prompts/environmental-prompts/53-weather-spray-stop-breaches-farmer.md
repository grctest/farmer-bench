# Prompt: The weather-spray-stop-breaches farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rain and wind spray stops** whose edge is obeying stop-spray rules mid-job and understanding the breach pricing and drift physics behind violations. The purpose is to find out whether this narrower spray-compliance tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Spray rules, breaches, drift terms, and penalties.
- `lat.md/weather.md` — Field weather, rain, and wind.
- `lat.md/tool-catalog.md` — Spray ticket and application tools, schema fallbacks.
- `lat.md/tool-domains.md` — Application and compliance tool groups.

From these documents first, understand how the world, the four-phase/365-day phase clock, field weather and spray tickets, work orders, and the public tool surface are supposed to work, and what a spray-compliant operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this label-compliant farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches rain and wind against spray-stop rules, halts jobs before a breach, understands breach pricing and drift terms, and accounts for rainfast intervals. It does not chase crop marketing, livestock, or energy — spray compliance is the whole edge, and this audit specifically tests whether stops and penalties are real or only advisory notices.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see the spray ticket, weather stop rules, and drift terms?
2. **Stop rules** — `weatherForSprayStop`, `sprayStopBreach`; does rain or wind genuinely trigger a mid-job stop?
3. **Breach pricing** — `priceSprayStopBreach`; is there a real financial penalty for continuing?
4. **Drift term** — `applySprayTicketDriftTerm`, `driftDepositionFactor`; does deposition physically cause violations?
5. **Job wiring** — crop-operations and crop-interventions; are stops enforced inside the actual spray loop?
6. **Rainfast** — `rainfastMet`; does post-spray rain revoke efficacy and force rework?
7. **Profit** — does a fixed-seed 365-day year reward obeying stops and punish breaches, or are they advisory only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/spray-ticket-terms.ts#` (`weatherForSprayStop`, `sprayStopBreach`) — are stop rules real and triggered?
- `src/farmbench/engine/spray-ticket-terms.ts#` (`priceSprayStopBreach`, `applySprayTicketDriftTerm`) — do penalties and drift terms settle?
- `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/crop-interventions.ts` — is stop wiring present in the job loop?
- `src/farmbench/engine/weather.ts#driftDepositionFactor`, `src/farmbench/engine/application-constraints.ts#rainfastMet` — are physical deposition and rainfast factors real?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do stop and breach states surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient rates, machinery upkeep, or marketing except where a spray-stop decision directly changes them. The lens is whether spray stops, breach pricing, and drift effects are live and consequential, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`, `src/farmbench/engine/community.ts#waterSetbackGate`.
- Relevant changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/tools/registry/observability.ts`.
- Resolved since the matching audit: the stopRule/breach preview gap is resolved; real cutoff comparison, complaint and cash penalty remain live.
- Remaining high-priority caveat: [Medium] automatic stop-rule pause is opt-in (strict ticket policy) only, no post-spray washoff is wired and the breach penalty is flat.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/findings-and-fixes.md`.
