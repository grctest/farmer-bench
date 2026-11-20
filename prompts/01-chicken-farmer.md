# Prompt: The chicken farmer (layers / broilers)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a chicken farmer** who runs a layer and/or broiler enterprise and nothing else. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Herds, Poultry lifecycle and hatchery, Owner load and wellbeing.
- `lat.md/livestock-systems.md` — Disease and health, Nutrition and growth, Welfare and husbandry, Housing and grazing, Routine procedures, Species-specific husbandry, Preventive herd health, Predation and barn hygiene.
- `lat.md/nutrient-herd-detail.md` — feed reserves, mortality.
- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — livestock tool groups and handlers.
- `lat.md/machinery-labor.md` — inputs and upkeep; `lat.md/compliance-trade.md` — food safety; `lat.md/enterprise-economics.md` — chains; `lat.md/events-markets.md` and `lat.md/marketing-channels.md` — prices and sale paths.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a poultry-only enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this chicken farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys chicks or pullets, houses them, feeds and waters them, keeps them healthy, runs an optional incubator/hatchery and layer-lighting program, collects eggs, and sells eggs, spent hens, or meat chickens. It does not run cows, bees, orchards, or a grain operation except to buy the feed it needs.

## 3. Trace the entire end-to-end operational loop

Walk every stage in order and check whether every action on offer is genuinely **exposed** (registered, provider-visible, schema-valid), **reachable** (correct phase, availability predicates, prerequisites, capacity), and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_herd_status`, care-due reasons, `get_profit_levers`, observation alerts, and whether the agent can discover the poultry seam at all.
2. **Acquisition** — `buy_livestock` for chicks/layers/broilers, `order_input` for feed/bedding, housing capacity via `checkHousingCapacity`/`HOUSING_KINDS`.
3. **Setup** — `manage_poultry` actions `register`, `set_eggs`, `place`, `light`, `molt`, `status`; is registration actually needed/reachable, and is the `hatchery` stream resolved at Night without agent rounds?
4. **Daily care** — `manage_livestock` feed/water/collect, `husbandry_task`, `manage_species_detail`/`perform_species_chore` for litter and egg collection, `manage_predation` controls, bedding and welfare.
5. **Health and breeding** — vaccination/treatment with withdrawal periods, parasite handling, `manage_herd_work`, `manage_shop`/parts, `manage_shop` repair; check that a treated bird cannot be sold early.
6. **Production** — pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg units accrual.
7. **Harvest and sale** — `sell_product` with `eggs`, `spent-hens`, `meat-chicken`; processor delivery slots and auction paths; `manage_harvest`-style logistics are not relevant but grade/settlement is.
8. **Profit** — does the year actually turn a positive NAV/cash result on any fixed seed, given pullet rearing time and feed cost?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the associated codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/poultry.ts` (`registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `advanceLayerProgramNight`, `startForcedMolt`, `poultryAlerts`) and `src/farmbench/tools/registry/poultry.ts` (`manage_poultry`) — registration, `manage_poultry` availability in `TOOL_REGISTRY`, phase gating, and that every action name the handler accepts is represented in the provider-facing schema (check `src/farmbench/tools/input-schema-fallbacks.*`).
- `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState`, `src/farmbench/engine/calibrated-livestock.ts` poultry baselines, `src/farmbench/engine/livestock-reserves.ts` (`reserveCoverageDays`, `dailyMortality`), `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/housing.ts#checkHousingCapacity`, `src/farmbench/engine/predation.ts`, `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/care.ts`.
- `src/farmbench/tools/livestock/registry-livestock.ts` (`manage_livestock`, `buy_livestock`) and `registry-livestock-sales.ts` (`sell_product` aliases `eggs`, `spent-hens`, `meat-chicken`): are mutation tools advertised before a herd exists (the tool catalog says only once a herd exists), and is the enabling tool discoverable? Do these sales actually settle into cash/inventory?
- `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/runner/dispatcher.ts` — do the poultry alerts and option hints reach the agent, and does `availableToolsForState` expose `manage_poultry` for a chicken-only farm?
- Whether the 365-day horizon can contain a profitable pullet-to-lay or broiler grow-out cycle, and whether the calibrated numbers are actually wired into the live path rather than dead constants.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cow, honey, orchard, greenhouse, or large-machinery tech trees except where a poultry action depends on them (feed purchases, housing, predator control). Owner fatigue is relevant only as an operational capacity constraint, not as a life-simulation story.

## 6. Deliverables

Create a new folder named `agent-readiness/chicken-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
