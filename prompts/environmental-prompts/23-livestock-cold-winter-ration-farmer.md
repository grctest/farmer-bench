# Prompt: The livestock-cold-winter-ration farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: cold winter and wind-chill** — the way freezing weather raises feed demand, bedding need and dangerous wind-chill, and how winter housing and rations decide survival. The purpose is to find out whether this narrower winter-survival tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth (cold uplifts, winter rations, housing).
- `lat.md/community-welfare.md` — Housing and pasture (winter shelter and housing capacity).
- `lat.md/nutrient-herd-detail.md` — Reserves and mortality (cold stress, dangerous wind-chill).
- `lat.md/weather.md` — cold snaps, wind-chill and freezing days.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — winter housing and ration tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a winter-hardy herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this winter-hardy herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads cold snaps and wind-chill, raises rations with species cold uplifts, allocates bedding, moves stock into winter housing, and keeps feed reserves above mortality thresholds. It does not run breeding programmes, health campaigns, or marketing — winter rationing and shelter are the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — cold forecast, wind-chill, herd status, feed and bedding reserves, housing capacity; does the agent see winter pressure versus supply?
2. **Cold uplift** — `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT` and the per-species demand raise under freezing weather.
3. **Winter ration and housing** — `winterRationForHousing`, housing placement, and whether these mutate state rather than just warn.
4. **Bedding** — `WINTER_BEDDING_MULTIPLIER`, bedding consumption and allocation.
5. **Wind-chill danger** — `coldStressIndex`, `stressIsDangerous` and whether dangerous thresholds surface before losses.
6. **Reserves and mortality** — cover days and cold-driven mortality settlement.
7. **Profit** — does a fixed-seed 365-day year reward winter preparation and punish under-feeding through mortality, or is winter cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a winter-hardy herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/grazing.ts#` (`RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`, `winterRationForHousing`, `WINTER_BEDDING_MULTIPLIER`).
- `src/farmbench/engine/livestock-depth.ts#` (`coldStressIndex`, `stressIsDangerous`).
- `src/farmbench/engine/livestock-tick.ts` — cold-uplift wiring: does the nightly tick apply cold uplifts, bedding and housing to ration demand and mortality?
- `src/farmbench/engine/livestock-reserves.ts#` (`reserveCoverageDays`, `dailyMortality`) — do cold-driven demand raises actually consume reserves and drive losses?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do cold warnings, uplift demand and housing/bedding tools surface with enabling tools before losses?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit newborn brooders, heat load, pasture rotation, or crop irrigation except where a winter decision directly changes them. The lens is whether winter ration and housing are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`.
- Relevant changed files: `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/livestock-husbandry.ts`.
- Resolved since the matching audit: the verified-correct set holds (`RUMINANT_COLD_UPLIFT`, `winterRationForHousing`, cold-stress helpers); none of the six findings was resolved.
- Remaining high-priority caveat: [High] confined housing silently assumes heated water and herd status is regime-blind.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/livestock-cold-winter-ration-farmer/findings-and-fixes.md`.
