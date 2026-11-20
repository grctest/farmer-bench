# Prompt: The swine / pork farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a hog farmer** raising pigs for pork, feed conversion, and optionally curing/processing. The purpose is to find out whether this narrower species tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth (rations, FCR, phases), Genetics and breeding, Disease and health, Welfare and husbandry, Routine procedures, Housing and grazing, Movement and processing, Preventive herd health.
- `lat.md/nutrient-herd-detail.md` — body condition, feed reserves, mortality; `lat.md/livestock.md` — Herds and Detail levels.
- `lat.md/crop-operations.md` — Value-added processing (curing); `lat.md/environmental-systems.md` — manure storage and waste handling.
- `lat.md/events-markets.md` and `lat.md/marketing-channels.md` — live-weight classes and sale paths; `lat.md/tool-catalog.md` — livestock/animal-care tools.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a swine enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hog farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys pigs or breeders, houses them, feeds phase-appropriate rations or TMR, manages health/withdrawal and welfare, grows them on a feed-conversion curve, and sells pork through live-animal or processing/carcass paths, optionally curing some product itself. It does not run cattle, sheep, poultry, bees, or a crop-for-sale enterprise except to grow or buy feed.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_herd_status`, weight/growth view, `get_market_status` weight classes, care-due and processing-slot notices.
2. **Acquisition** — `buy_livestock` for swine, `order_input` feed and minerals, `mix_tmr`, housing capacity and stocking pressure.
3. **Feeding** — `SPECIES_RATIONS` phases, `evaluateRation`, ration switch penalty, bunk space, heat intake factor, reserve coverage; does a single season reach market weight?
4. **Breeding and health** — breeding windows/gestation, colostrum for piglets, vaccination/treatment with withdrawal, quarantine/reportable disease, routine castration/tagging, `manage_herd_work` weigh/drench.
5. **Welfare and housing** — `welfareBand`/premium, free-range vs confinement bands, space and heat stress, parasite load, dead-stock disposal.
6. **Sale/processing** — `sell_product` with `pork`, `send_to_processing`, processor daily capacity, `auctionFeeSchedule`, movement certificates/standstill, optionally `build_processing_line` + curing batch.
7. **Profit** — does a fixed-seed 365-day grow-out pay back feed, housing, health, and processing costs?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-ration.ts` (`SPECIES_RATIONS`, `evaluateRation`, `TMR_COMPONENTS`, `rationSwitchPenalty`, `heatIntakeFactor`, `assessBunkSpace`), `livestock-growth.ts` (`SPECIES_GROWTH_CURVES`, `weightAtAgeKg`), `livestock-reserves.ts`, `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`/`feedForGainKg`.
- `src/farmbench/engine/livestock-breeding.ts`, `livestock-disease.ts`, `livestock-health.ts#checkLivestockSaleAllowed`, `livestock-husbandry.ts` (disposal compounding, arrival standstill), `livestock-welfare.ts`, `housing.ts`, `housing-grazing.ts`, `routine-husbandry.ts`, `herd-health-programme.ts`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`pork`, `speciesForLivestockProduct`, `graded-carcass`), `registry-livestock-depth.ts#manageProcessorQueue`, `src/farmbench/tools/registry/markets.ts#send_to_processing`, `src/farmbench/engine/livestock-processing.ts` (`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`, `auctionFeeSchedule`), `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (curing).
- `src/farmbench/tools/livestock/registry-livestock.ts` (`buy_livestock`, `manage_livestock`), `src/farmbench/tools/registry/inputs.ts#mix_tmr`, `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/input-schema-fallbacks.*`.
- `src/farmbench/engine/state/invariants-livestock.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts#availableToolsForState` — confirm tool availability and sale gates on a pig-only farm.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy, sheep, poultry, or apiary tech trees except where they share a generic livestock handler. Grain growing is in scope only as feed supply.

## 6. Deliverables

Create a new folder named `agent-readiness/swine-pork-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
