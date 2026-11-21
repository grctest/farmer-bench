# Prompt: The body-condition and reserve farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a condition watcher** whose edge is early warning — scoring body condition, trending its direction, and keeping feed and water reserves above the mortality line through freezes and shortages. The purpose is to find out whether this narrower condition tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/nutrient-herd-detail.md` — Body condition and hazards, Reserves and mortality.
- `lat.md/livestock-systems.md` — Nutrition and growth (reserves, hunger/thirst tiers, freeze).
- `lat.md/livestock.md` — Herds (mortality checks, care neglect).
- `lat.md/crops.md` — Forage enterprise (reserve cover days, home-grown feed).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock reserve and observation tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a condition-watched herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-crashing herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scores condition, reads trends, projects reserve cover, tops up before freezes, and intervenes before mortality tiers bite. It does not formulate rations, breed, or market — condition vigilance is the whole edge, and unlike the ration nutritionist it tests the monitoring and reserve path rather than the mix.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_herd_status`; does the agent see condition scores, trends, reserve days, and quality?
2. **Scoring** — body-condition scores and direction trends per herd.
3. **Reserves** — feed and water cover projections, quality reports, nominal valuation of stored feed.
4. **Shortage tiers** — hunger/thirst tiers from sequential allocation, freeze fractions on water, condition drift.
5. **Mortality** — daily shortage mortality and its triggers, and whether top-ups avert it.
6. **Recovery** — reserve rebuilding, forage-budget cover days, and condition rebound after intervention.
7. **Profit** — does a fixed-seed 365-day year reward vigilance and punish neglect through survival and sale condition, or is monitoring cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a watched herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-depth.ts#` (`bodyConditionScore`, `bcsTrend`, `feedHazardTrigger`), `src/farmbench/engine/livestock-reserves.ts#` (`reserveCoverageDays`, `conditionDrift`, `dailyMortality`, `reserveQualityReport`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`, `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `waterFreezeFraction`).
- `src/farmbench/engine/livestock.ts#` (`mortalityCheck`, `updateLivestock`), `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/forage.ts#` (`setForageBudget`, `forageCoverDays`, `forageAlerts`).
- Reserve purchase/top-up and forage-budget tools — are quantity, timing, and budget arguments expressible and settled into reserves?
- `src/farmbench/engine/observe.ts#buildObservation` (`forageAlerts` and herd alerts) — do scores, trends, and cover warnings surface with enabling tools before the mortality line is crossed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, health programmes, or price strategy except where a reserve decision directly changes them. The lens is whether condition monitoring is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/body-condition-reserve-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
