# Prompt: The seedbed and plant-population farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a stand-establishment specialist** whose edge is emergence — tuning seed populations, seedbed preparation, and downforce so every acre emerges even and stress-tolerant. The purpose is to find out whether this narrower establishment tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Interventions (seedbed, downforce, establishment), Harvest losses and field history.
- `lat.md/crops.md` — Crop development (stands opening), Soil (texture, trafficability).
- `lat.md/machinery-labor.md` — Inputs and upkeep (seed populations, seed orders).
- `lat.md/weather.md` — Crusting rain and frost-kill effects on young stands.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — planting work-order tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-emerged stand is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this even-emerging farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sets populations per crop and field, prepares seedbeds, tunes downforce, and replants only when populations truly fail. It does not manage fertility, pests, or markets — emergence is the whole edge, and unlike the planting-window farmer it tests how the seed goes in rather than when.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`; does the agent see texture, trafficability, and prior-stand history?
2. **Populations** — per-acre seeding rates per crop and their seed-cost math.
3. **Seedbed and downforce** — establishment factors from tillage finish and planter downforce.
4. **Planting settlement** — stands opening with establishment effects, seed consumption on bound versus queued orders.
5. **Early threats** — crusting emergence loss, frost kill, and population-based replant triggers.
6. **Stand value** — growing-crop valuation reflecting established versus thin stands.
7. **Profit** — does a fixed-seed 365-day year reward good establishment and punish thin stands through yield, or is emergence cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block an even stand. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/crop-interventions.ts#` (`plantingSeedbedFactor`, `downForceEstablishmentFactor`), `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`.
- `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/timing-curves.ts#` (`crustingEmergenceLossFraction`, `frostKillFactor`, `replantTriggered`).
- `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `src/farmbench/engine/soil.ts#` (`isTrafficable`, `soilTrafficabilityReason`, `fieldCapacityMmForTexture`).
- Planting work-order tools — are population, seedbed, and downforce arguments expressible, and does settlement read them?
- `src/farmbench/engine/observe.ts#buildObservation` — do trafficability blocks, establishment outcomes, and replant triggers surface with enabling tools before a thin stand is locked in?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit variety choice, fertility, pest control, or marketing except where an establishment decision directly changes them. The lens is whether stand establishment is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/seedbed-plant-population-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
