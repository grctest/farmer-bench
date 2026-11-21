# Prompt: The herd-work-day farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a muster-day manager** whose edge is handled herds — booking mustered hoof-trim, weigh, and FEC-directed drench sessions, reading real weights without inventing performance, and keeping the vaccine fridge cold so treatments work. The purpose is to find out whether this narrower herd-work tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Herd-work days (muster, weigh, drench, fridge), Routine procedures.
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards (BCS trends, feed-hazard triggers).
- `lat.md/livestock.md` — Herds (care ages, neglect flags).
- `lat.md/finance.md` — Ledger postings for session costs and treatment charges.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — herd-work tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-mustered herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hands-on herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent books muster days, weighs to learn true condition, drenches only on FEC direction with resistance awareness, and protects vaccine efficacy with power. It does not formulate rations, breed, or market — handling is the whole edge, and unlike routine-procedure or health-programme farmers it tests the mustered session (yard, weigh, drench, fridge) rather than individual treatments.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd weights, condition, drench history, fridge state; does the agent see what a muster would learn?
2. **Booking** — scheduling priced muster days and their capacity and timing.
3. **Weigh sessions** — seeded weight readings defaulting to species baselines for unweighed herds, and average-weight updates that cannot invent performance.
4. **Drench decisions** — FEC-directed drenching, efficacy math, compounding resistance accumulators, and treatment recording.
5. **Cold chain** — fridge warming without power and its effect on vaccine efficacy at Night.
6. **Condition follow-through** — BCS trends and feed-hazard responses after sessions reveal true state.
7. **Profit** — does a fixed-seed 365-day year reward mustered decisions and punish blind management through condition and treatment costs, or are sessions cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a handled herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/herd-work.ts#` (`scheduleHerdWorkDay`, `runWeighSession`, `runDrenchDecision`, `advanceHerdWorkNight`), `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` (unweighed-herd defaulting).
- `src/farmbench/engine/application-constraints.ts#drenchEfficacy` (or its husbandry equivalent) and `src/farmbench/engine/livestock-health.ts#recordTreatment` — resistance and recording paths for drench decisions.
- `src/farmbench/engine/livestock-depth.ts#` (`bodyConditionScore`, `bcsTrend`, `feedHazardTrigger`), `src/farmbench/engine/livestock-reserves.ts#conditionDrift`.
- `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` (`manage_herd_work`) — are session, weigh, and drench arguments expressible and settled with seeded outcomes?
- `src/farmbench/engine/observe.ts#buildObservation` — do session dues, weight findings, and fridge warnings surface with enabling tools before condition drifts unseen?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit individual routine procedures, scheduled health programmes, ration formulation, or marketing except where a muster decision directly changes them. The lens is whether herd-work days are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/herd-work-day-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
