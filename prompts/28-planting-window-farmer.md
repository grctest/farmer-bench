# Prompt: The planting-window farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a planting-timing specialist** whose edge is the calendar — hitting optimum GDD/soil-temperature windows, respecting frost gates, triggering replant decisions, and staying inside insurance planting deadlines. The purpose is to find out whether this narrower timing tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Planting timing and weather losses, Crop development (GDD, vernalization, photoperiod).
- `lat.md/weather.md` — Daily weather, Forecasts, Field weather (frost, hail, drift).
- `lat.md/information-programs.md` — Insurance (final planting dates, prevented planting, coverage voids).
- `lat.md/land-water.md` — Irrigation frost gates and planting gates.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — planting work-order tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a timing-driven planting operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this timing-obsessed farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches soil-temperature gates and forecasts, plants each field inside its optimum window, evaluates crusting/frost/heat damage for replant triggers, and files planting so insurance coverage is never voided. It does not optimize fertility, trade grain, or run livestock — the calendar is the whole edge, and unlike broad crop audits it never touches a rate or a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, forecast reads; does the agent see GDD progress, soil-temperature gates, and per-crop optimum windows?
2. **Window planning** — early/late yield slopes per crop, soil-temperature gates, frost-tender crop gates and overrides.
3. **Planting execution** — planting work orders binding machines/operators, seedbed and establishment factors at planting.
4. **Damage and replant** — crusting emergence loss after heavy rain, frost-kill factors, population-based replant triggers.
5. **Coverage protection** — final-planting deadlines, coverage-void factors, prevented-planting settlement when windows are missed entirely.
6. **Heat at flowering** — flowering-heat yield factors and their stage specificity.
7. **Profit** — does a fixed-seed 365-day year reward on-time planting and punish late planting through yield and coverage, or is timing cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/timing-curves.ts#` (`PLANTING_SLOPES`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `crustingStandFactor`, `frostKillFactor`, `floweringHeatFactor`, `shatterLossFactor`, `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `floweringHeatYieldFactor`).
- `src/farmbench/engine/phenology.ts#` (`createCropStand`, `gddForDay`, `stageForGdd`, `vernalizationProgress`, `photoperiodFactor`, `dailyQualityProduct`), `src/farmbench/engine/agronomy.ts#` (`createAgronomySystem`, `quarterlyCropGdd`, chilling/vernalization helpers).
- `src/farmbench/engine/insurance-engine.ts#` (`settleDuePreventedPlanting`), `src/farmbench/engine/water-rights.ts#` (`frostPlantingGate`, `FROST_TENDER_CROPS`).
- `src/farmbench/tools/registry-work-order-planting.ts#`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` — does planting settle a stand with window effects, and is seed consumed for bound versus queued orders?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do window deadlines, gate blocks, and replant triggers surface with enabling tools before coverage is voided?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility programs, pest control, harvest logistics, or marketing except where a planting date directly changes them. The lens is whether timing is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/planting-window-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
