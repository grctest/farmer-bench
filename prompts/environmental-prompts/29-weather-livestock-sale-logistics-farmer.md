# Prompt: The weather-livestock-sale-logistics farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: weather and livestock sale logistics** — the way heavy rain and extreme heat cause missed processor pickups, delaying and discounting animal sales. The purpose is to find out whether this narrower sale-logistics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — Events and market/logistics conditions.
- `lat.md/marketing-channels.md` — processor channels, sale terms and discounts.
- `lat.md/weather.md` — heavy rain and extreme heat.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock sales tool group, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what reliable livestock sales are supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this market-smart herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent times animal sales to processor pickups, watches heavy rain and extreme heat for missed pickups, and accounts for resulting delays and discounts before confirming a sale. It does not run ration, breeding or health programmes, or crop marketing — sale logistics are the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — weather forecast, sale-ready animals, processor pickup schedule and channel terms; does the agent see pickup risk ahead?
2. **Pickup outcome** — `processorPickupOutcome` under rain and heat, and whether bad weather actually forces a miss.
3. **Delays** — missed pickups, rescheduling and timing settlement.
4. **Discounts** — weight and quality discounts driven by heat or rain delay.
5. **Sale execution** — `sellLivestockProduct`, real inventory mutation and revenue settlement.
6. **Observation** — do pickup risk and discount signals surface in time to change the sale decision?
7. **Profit** — does a fixed-seed 365-day year reward timing sales around weather and punish missed pickups through discounts, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block reliable sales. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` — does weather actually drive missed pickups?
- `src/farmbench/engine/weather.ts#dailyWeather` — do rain and heat signals reach the pickup outcome?
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` — is the sale mutation exposed to native tool callers and settled?
- `src/farmbench/engine/observe.ts#buildObservation` — do pickup risk and discount signals surface before the sale is committed?
- `src/farmbench/tools/input-schema-fallbacks.*` — are species, weight, channel and quantity sale arguments expressible by a native tool caller?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration, breeding or health programmes, or crop marketing except where a livestock sale decision directly changes them. The lens is whether weather-driven sale logistics are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/weather-livestock-sale-logistics-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`.
- Relevant changed files: `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/livestock-health.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: pickup risk is forward-looking (it reads the future due day); the sale counterfactual is present.
- Remaining high-priority caveat: [Medium] the herd-status pickup risk reads actual future weather rather than the forecast, and there is no pre-emptive reschedule or cancel of a booked pickup.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/weather-livestock-sale-logistics-farmer/findings-and-fixes.md`.
