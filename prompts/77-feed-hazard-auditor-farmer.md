# Prompt: The feed-hazard auditor farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a feed-safety screener** whose edge is refusal — flagging dangerous rations and contaminated feed before health cuts, condition drift, and mortality compound. The purpose is to find out whether this narrower feed-hazard tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/nutrient-herd-detail.md` — Body condition and hazards (hazard triggers, condition drift).
- `lat.md/livestock-systems.md` — Disease and health (contaminated-ration health cuts), Nutrition and growth.
- `lat.md/compliance-trade.md` — Food safety (residue and withdrawal interplay on fed animals).
- `lat.md/crops.md` — Forage enterprise and storage (mycotoxin and spoilage reaching feed).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock observation and ration tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a hazard-free feeding program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-poisoned herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent screens every ration and stored lot for hazards, quarantines suspect feed, and reformulates around the risk. It does not optimise gain, breed, or market — hazard screening is the whole edge, and unlike the ration nutritionist it tests the refusal path rather than the mix.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — ration and stored-feed hazard flags; does the agent see danger before feeding?
2. **Triggering** — feed-hazard triggers firing on dangerous rations and lots.
3. **Health cuts** — contaminated-ration health factors reducing herd health when hazards are fed.
4. **Condition** — condition drift and mortality following hazard exposure.
5. **Quarantine** — suspect-lot handling, disposal, and replacement sourcing.
6. **Mycotoxin path** — warm wet storage and spoilage risks reaching feed quality.
7. **Profit** — does a fixed-seed 365-day year reward screening and punish feeding hazards through health and survival, or are hazards cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block hazard-free feeding. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`.
- `src/farmbench/engine/livestock-reserves.ts#` (`reserveQualityReport`, `conditionDrift`, `dailyMortality`), `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/storage-logistics.ts#` (`siloHeatingRisk`, `advanceWetHoldingClocks`) and `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (not `storage-logistics.ts`), which is now also read on the sale side in `src/farmbench/engine/market-system.ts`.
- Ration-screening and lot-quarantine tools — are hazard flags readable and suspect lots holdable before feeding?
- `src/farmbench/engine/observe.ts#buildObservation` — do hazard triggers, quality reports, and spoilage warnings surface with enabling tools before the hazardous ration is fed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration optimisation, breeding, health programmes, or marketing except where a hazard decision directly changes them. The lens is whether feed-hazard screening is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/feed-hazard-auditor-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
