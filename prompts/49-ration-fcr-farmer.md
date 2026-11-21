# Prompt: The ration-and-FCR farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a feed-efficiency nutritionist** whose edge is the ration — phased mixes scored against needs, heat-adjusted intake, bunk-space discipline, and transition penalties managed so every kilogram of feed becomes gain. The purpose is to find out whether this narrower nutrition tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth (rations, TMR, growth curves, heat intake, bunk space, minerals).
- `lat.md/nutrient-herd-detail.md` — Reserves and mortality, Body condition and hazards.
- `lat.md/livestock.md` — Herds (feed/water reserves, mortality checks).
- `lat.md/crops.md` — Forage enterprise (home-grown feed budgets and cover days).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock ration and reserve tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a feed-efficient herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this efficient-gain herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scores mixes against phase needs, adjusts for heat and water sizing, respects bunk space, avoids ration-switch penalties, and keeps reserves above mortality thresholds. It does not breed, market, or manage health programmes — feed conversion is the whole edge, and unlike forage-only or grazing farmers it tests purchased and mixed rations rather than pasture.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd status, ration scores, reserve cover days and quality; does the agent see needs versus supply?
2. **Mix design** — species rations, TMR components, mix scoring against phase needs.
3. **Weather adjustment** — thermal bands, heat intake factors, water sizing, and freeze effects on reserves.
4. **Delivery discipline** — sequential share allocation, hunger/thirst tiers, bunk-space limits, switch penalties.
5. **Growth** — growth curves, weight-at-age, feed-for-gain math, body-condition drift.
6. **Hazards** — contaminated-ration health cuts, feed-hazard triggers, mineral deficiency and copper-toxicity bounds.
7. **Profit** — does a fixed-seed 365-day year reward efficient rations and punish waste and switches through gain and mortality, or is nutrition cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block an efficient herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-ration.ts#` (`SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `thermalBandsForDay`, `heatIntakeFactor`, `sizeWater`, `rationSwitchPenalty`, `assessBunkSpace`, `conceptionProbability`), `src/farmbench/engine/calibrated-livestock.ts#` (`SPECIES_LIFECYCLE_BASELINES`, `feedForGainKg`).
- `src/farmbench/engine/livestock-growth.ts#` (`SPECIES_GROWTH_CURVES`, `weightAtAgeKg`), `src/farmbench/engine/livestock-reserves.ts#` (`allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `waterFreezeFraction`, `reserveQualityReport`, `reserveCoverageDays`, `conditionDrift`, `dailyMortality`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`), `src/farmbench/engine/livestock-nutrition.ts#` (`mineralBalancingDose`, `assessCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`).
- `src/farmbench/engine/livestock-depth.ts#` (`bodyConditionScore`, `bcsTrend`, `feedHazardTrigger`), `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `src/farmbench/engine/forage.ts#` (`setForageBudget`, `forageCoverDays`, `baleForage` consuming through `consumeInventoryQuantity`).
- Ration and reserve tools in the livestock registries — are species, phase, mix, and quantity arguments expressible by a native tool caller?
- `src/farmbench/engine/observe.ts#buildObservation` — do ration scores, reserve cover, and hazard warnings surface with enabling tools before a shortage kills?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit breeding, health programmes, grazing rotations, or price strategy except where a ration decision directly changes them. The lens is whether feed efficiency is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/ration-fcr-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
