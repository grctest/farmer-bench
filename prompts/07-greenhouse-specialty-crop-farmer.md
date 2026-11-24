# Prompt: The greenhouse / protected high-value crop farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a protected-cultivation specialist** who grows high-value crops in a greenhouse/nursery and sells them through postharvest and direct channels. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Greenhouse climate and IPM, Nurseries and greenhouses, Soil amendments and biologicals, Intercropping.
- `lat.md/crop-operations.md` — Specialty post-harvest and protected cultivation, Value-added processing, Quality grading, Hauling and storage.
- `lat.md/precision-agronomy.md` — Beneficial insects, Pest pressure; `lat.md/compliance-trade.md` — Certifications, Application label checks.
- `lat.md/marketing-channels.md` — Direct channels, Specialty contracts; `lat.md/weather.md` — field weather and frost gates.
- `lat.md/tool-catalog.md` — Crop and animal expansion group.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a protected-cultivation enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this greenhouse farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds a protected structure, enables and adjusts greenhouse climate nightly, raises transplants, plants high-value catalog crops, scouts sticky cards, releases beneficials, harvests, runs a wash/pack/cool/grade line, and sells through direct or specialty channels. It does not run livestock, bees, broad-acre grain, or a processing factory beyond its own postharvest line.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, climate history.
2. **Capital/setup** — `build_protected_structure` (capital/NAV), `manage_greenhouse` `enable`, `setGreenhouseClimate` vent/heat/closed, nightly energy billing and humidity drift.
3. **Transplants** — `raise_transplants`, `useTransplantBatch`/`plant_transplants`, batch dating/expiry, establishment bonus.
4. **Planting and tending** — `plant_field`, `manage_greenhouse scout` (noisy sticky-card counts), `manage_greenhouse beneficials`, pest pressure, label/REI gates.
5. **Harvest and postharvest** — `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, grade upgrade, daily capacity, loss/energy charges.
6. **Sale and profit** — direct/CSA/food-hub or specialty premium sale from a graded lot; does a fixed-seed 365-day cycle pay back structure + line capital and energy?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/greenhouse-climate.ts` (`enableGreenhouseClimate`, `setGreenhouseClimate`, `advanceGreenhouseNight`, `greenhouseDiseaseFactor`, `scoutGreenhouse`), `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` (`enable`, `climate`, `scout`, `beneficials`, `status`) — registration, schemas, phase availability, and that sticky cards return noisy data without leaking hidden pressure.
- `src/farmbench/engine/protected-cultivation.ts` (`PROTECTED_STRUCTURES`, `buildProtectedStructure`, `protectedYieldFactor`, `frostBufferC`, `advanceProtectedNight`) and `src/farmbench/tools/registry/crop-animal-expansion.ts` (`build_protected_structure`, `get_protected_structure_status`) — is the structure actually NAV-bearing and does its yield buffer reach crop settlement?
- `src/farmbench/engine/transplants.ts` (`raiseTransplants`, `useTransplantBatch`) and the `raise_transplants`/`plant_transplants` tools — batch readiness, dating and capped bonus actually consumed by normal planting settlement.
- `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES`, `buildPostharvestLine`, `processHarvestLot`) and `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` — capacity, grade upgrade, and whether a postharvest lot can actually be sold.
- `src/farmbench/engine/beneficials.ts`, `pests.ts`, `direct-channels.ts`, `specialty-contracts.ts`, `src/farmbench/tools/registry/markets.ts` — do the premium channels accept the upgraded lot, and are their standing/capacity gates reachable?
- `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` (protected-field bounds are here, not in `invariants-advanced-systems.ts`), `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts` — do greenhouse alerts reach the agent and are the tools visible on a protected field?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, apiary, generic grain marketing, or land-expansion tech trees except where they supply inputs or capital to the protected enterprise.

## 6. Deliverables

Create a new folder named `agent-readiness/greenhouse-specialty-crop-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
