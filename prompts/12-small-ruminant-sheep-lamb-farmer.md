# Prompt: The sheep / small-ruminant farmer (wool and lamb)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a small-ruminant farmer** running sheep (or goats) for wool and lamb, plus pasture, shearing, hoof/parasite care, and guardian-dog support. The purpose is to find out whether this narrower husbandry tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This tests a species-specific branch that none of the existing cattle/poultry prompts exercise.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Routine procedures, Welfare and husbandry (shearing), Species-specific husbandry (hoof/parasite checks, guardian-dog walks), Housing and grazing, Disease and health, Nutrition and growth, Movement/processing.
- `lat.md/livestock.md` — Herds, Detail levels, Owner load; `lat.md/nutrient-herd-detail.md` — reserves, body condition, mortality.
- `lat.md/community-welfare.md` — Housing and pasture, Animal care; `lat.md/environmental-systems.md` — waste/dead-stock deadlines.
- `lat.md/events-markets.md` and `lat.md/marketing-channels.md` — prices and sale paths; `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — livestock tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a small-ruminant enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this sheep farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys sheep, pastures and houses them, breeds and lambs them, shears once, runs hoof trimming/tagging/dental and FEC-directed drench sessions, uses guardian dogs and predator controls, and sells wool, lamb, and culls. It does not run cows, pigs, bees, or a crop-for-sale enterprise except to grow or buy forage.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_herd_status` care-due reasons, `get_species_status`, `get_welfare_report`, predator alerts; are hoof/shear/drench due dates visible?
2. **Acquisition** — `buy_livestock` for sheep, `order_input` feed/minerals, `manage_pasture`/grazing lease, housing capacity.
3. **Registration and chores** — `register_species_detail`, `perform_species_chore` (hoof checks, parasite checks, dog walks, litter), `manage_livestock` feed/water, `husbandry_task`.
4. **Routine procedures** — dehorning, castration, tagging, hoof trimming, dental checks via `manage_livestock`; operator skill and cash gates; seeded complications and bounded records.
5. **Health and shearing** — vaccination, treatment and withdrawal periods, FEC drench via `manage_herd_work` actions `schedule`/`weigh`/`drench`, `shearWool` into a saleable lot, `shearReliefActive` heat relief.
6. **Predation/pasture** — `manage_predation` controls, `checkRotation`/`grazePaddock` rest and residual limits, stocking density penalties, `manage_forage` hay budget.
7. **Sale and profit** — `sell_product` with `wool` and `lamb`, cull sales, auction/processor capacity; does a fixed-seed 365-day year pay back feed, shearing labor, and disease control?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/species-husbandry.ts` (`SPECIES_CHORES`, `registerSpeciesDetail`, `performSpeciesChore`, `speciesChoreAlerts`) and `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` — species gate, costs, intervals, and whether sheep-specific chores are actually enabled.
- `src/farmbench/engine/routine-husbandry.ts` (`ROUTINE_PROCEDURES`, `applyRoutineProcedure`), `src/farmbench/engine/animal-enterprises.ts#shearWool`, `src/farmbench/engine/herd-work.ts` (`scheduleHerdWorkDay`, `runWeighSession`, `runDrenchDecision`, `advanceHerdWorkNight`), `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`.
- `src/farmbench/engine/grazing.ts` (`checkRotation`, `grazePaddock`, `PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`), `housing-grazing.ts` (`stockingDensityAuHa`, `overstockingMortalityUplift`), `housing.ts#checkHousingCapacity`, `predation.ts`, `forage.ts`, `livestock-reserves.ts`, `livestock-disease.ts`, `livestock-health.ts#checkLivestockSaleAllowed`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`wool`, `lamb`, species resolution), `src/farmbench/tools/registry/animal-care.ts` (`husbandry_task`, `get_welfare_report`), `src/farmbench/tools/livestock/registry-livestock.ts` (`manage_livestock`, `buy_livestock`), `src/farmbench/tools/input-schema-fallbacks.*`.
- `src/farmbench/engine/state/invariants-livestock.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts#availableToolsForState` — are sheep tools advertised once a herd exists, and do alerts name their enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy, poultry, apiary, or processing tech trees except where they supply feed or a sale path for sheep products. Owner fatigue is in scope only as an operational capacity constraint.

## 6. Deliverables

Create a new folder named `agent-readiness/small-ruminant-sheep-lamb-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
