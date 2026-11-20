# Prompt: The forage-and-hay enterprise farmer

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a hay/forage farmer** whose product is standing hay and baled lots — sold for feed or consumed by a small home herd — with weather-driven curing, storage spoilage, lab results, and a head-day feed budget. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Forage enterprise (`FORAGE_CROPS`, `FORAGE_STORAGE`, cutting, curing, baling, provenance, budget).
- `lat.md/crop-operations.md` — Quality grading, Harvest losses, Hauling and storage.
- `lat.md/livestock-systems.md` — Nutrition and growth (ration consumption of hay); `lat.md/livestock.md` — Herds.
- `lat.md/information-programs.md` — Physical letters and light triage (lab-result latency); `lat.md/weather.md` — rain during cure.
- `lat.md/scheduler.md` — work orders; `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — forage tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a forage enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hay farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent plants a forage crop, starts a cut from seeded weather, cures windrows over Night, bales into a provenance lot plus an ordinary `hay` inventory lot, sets a head-day forage budget, handles lab results after the shared latency, sells surplus hay or feeds it home. It does not run a dairy or beef enterprise for sale, nor grain marketing.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `manage_forage status`, field/crop status, weather forecast, `get_profit_levers`.
2. **Establishment** — plant an eligible forage crop via `plant_field`, check `FORAGE_CROPS` bands and catalog access.
3. **Cutting** — `manage_forage` cut action/`beginForageCut`, `work-order` forage creation, weather gating and cut timing.
4. **Curing and baling** — `advanceForageNight` on the `forage` stream, rain/spoilage on `forage.spoilage`, `baleForage` minting provenance + `hay` lots.
5. **Budget and labs** — `setForageBudget`, `forageCoverDays`, lab result arrival via the letters/latency rule, quality effect on price.
6. **Sale/use** — sell `hay` lots via the public market tools, or feed them through `mix_tmr`/ration; confirm lot consumption is real.
7. **Profit** — does a fixed-seed 365-day forage year pay back seed, cutting, baling, and storage spoilage?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/forage.ts` (`FORAGE_CROPS`, `FORAGE_STORAGE`, `beginForageCut`, `advanceForageNight`, `baleForage`, `setForageBudget`, `forageCoverDays`, `forageAlerts`, `applyForageWorkOrderCompletion`), `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, `src/farmbench/tools/registry/field-work.ts` (forage actions).
- `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/letters.ts` (lab result latency), `src/farmbench/engine/storage-logistics.ts` (hay lots/spoilage).
- `src/farmbench/engine/livestock-ration.ts#evaluateRation`/`TMR_COMPONENTS`, `src/farmbench/tools/registry/inputs.ts#mix_tmr` — hay lots are actually consumable.
- `src/farmbench/tools/registry/markets.ts` — is there a usable sale tool for a `hay` lot, or a dead end after baling? Check `sell_product`/`sell_spot` product ids and grade handling.
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts#availableToolsForState` — forage tools are visible and their arguments are expressible.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cow/dairy depth or grain marketing except where hay feeds a herd or competes for a field.

## 6. Deliverables

Create a new folder named `agent-readiness/forage-hay-enterprise-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
