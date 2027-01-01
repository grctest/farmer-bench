# Prompt: The winter-colony-survival farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: winter loss, feed shortfalls, and queen failure decide spring colony strength**. The purpose is to find out whether this overwintering-survival model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Apiary overwintering, feeding, requeening, and colony losses.
- `lat.md/nutrient-herd-detail.md` — Reserves and mortality as they apply to colony feed stores.
- `lat.md/community-welfare.md` — Standing effects of colony losses and husbandry.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an overwintering-focused apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent feeds colonies to avoid winter ration shortfalls, manages Varroa before winter, requeens failed or queenless hives, and plans spring splits around survivors. It does not run crops for sale, cattle, poultry, or greenhouses; colony survival is the sole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_bee_treatment_guard`, observation alerts; can the agent see colony strength, feed stores, queen status, and mite load before winter?
2. **Winter survival curve** — `apiaryWinterSurvivors`, `CALIBRATED_APIARY`; is the calibrated loss curve live and affecting colony counts?
3. **Feed shortfall** — day-60 ration penalty, `beeFeedTicksRemaining`; does running out of feed actually kill or weaken colonies?
4. **Queen failure** — queenless population loss and requeening recovery; does `manage_bees requeen` actually recover a failed queen?
5. **Varroa carryover** — mite pressure entering winter; does it compound overwinter losses?
6. **Spring build** — do surviving colonies drive honey flow and pollination contracts in spring?
7. **Profit** — does a fixed-seed 365-day year reward overwintering strong colonies and punish neglect, or is winter loss cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/calibrated-livestock.ts#apiaryWinterSurvivors`, `#CALIBRATED_APIARY` — are calibrated winter-survival values actually used by the simulation?
- `src/farmbench/engine/bees.ts#createApiarySystem` — is the day-60 ration penalty applied to feed-short colonies?
- `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining` — does the feed-tick countdown actually drive starvation loss?
- `src/farmbench/catalog/data/apiary/apiary.json#colony` (queen failure and queenless loss fields such as `annual_queen_failure_probability`, `queenless_population_loss_per_week`, `requeening_recovery_days`) — are these live and calibrated?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do feed gaps, queen failure, and winter risk surface with enabling tools before losses occur?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop, cattle, poultry, or greenhouse tech trees except where overwintered colony strength changes honey or pollination. The lens is whether winter colony survival is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/winter-colony-survival-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#APIARY_QUEEN_CHECKPOINT_DAYS`, `src/farmbench/engine/bees.ts#nextQueenCheckpoint`.
- Relevant changed files: `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/bees-winter-storage.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/foundation.ts`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts`, `src/farmbench/tools/livestock/registry-apiary-contracts.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, `src/farmbench/tools/livestock/bees.ts`.
- Resolved since the matching audit: the profitable overwintering lens, nightly removal loop, starvation debits, requeening, varroa carryover, honey traceability on harvest and sale, residual-honey treatment clearance, field-less paid pollination rent-out, and the next queen checkpoint readout are resolved.
- Horizon: winter loss settles on day 365 Night. The spring recovery payoff (honey flow and pollination settlement on surviving colonies) is observed in the following season, so run the lens over `--years 2` (or more) when scoring spring build; a single 365-day year scores only the terminal hive value and avoided write-off.
- Remaining high-priority caveat: none blocking the overwintering survival lens.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/winter-colony-survival-farmer/findings-and-fixes.md`.
