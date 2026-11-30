# Prompt: The yard-runoff ditch-contamination farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rain on an uncontained yard routes effluent toward the ditch and raises contamination risk through a single conveyance share**. Erosion prompts cover field sediment, not yard routing.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Drainage` — outlets, conveyance and sediment.
- `lat.md/environmental-systems.md#Manure management` — yard storage and runoff.
- `lat.md/community-welfare.md#Community standing` — complaint consequence.
- `lat.md/weather.md#Daily weather` — rain events that drive routing.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a livestock yard beside a ditch with containment as the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the yard readout expose containment state, ditch proximity and the last rain event?.
2. **Routing** — does `yardRunoffRouting` derive a conveyance share from rain and containment, not a caller flag?.
3. **Conveyance** — does `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry the routed mass into the waterway?.
4. **Consequence** — does a contamination event or neighbour complaint follow from the computed share, with a specific enabling tool?.
5. **Profit** — does a fixed-seed wet year show a real standing or compliance cost versus a contained yard counterfactual?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the routing helper may be neutralised at its only live call site by hardcoded containment; verify whether contamination can ever fire. Specifically verify:

- `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting`, `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare`, `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa` — that routing computes a real share.
- `src/farmbench/engine/tile-drainage.ts#drainageNightEffects`, `src/farmbench/engine/automation.ts#advanceDrainageNight`, `src/farmbench/engine/community.ts` — whether the share reaches a priced consequence.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/soil.ts#runoffForField`, `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `src/farmbench/engine/community.ts#WATER_SETBACK_NEIGHBOUR_ID`, `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`.
- Relevant changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/tile-drainage.ts`.
- Resolved since the matching audit: conveyance-aware sediment is now consumed in live settlement; helper math, Night maintenance and the manure complaint path are live.
- Remaining high-priority caveat: [High] containment is still hardcoded at the only Night caller, so routing never produces a complaint.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer/findings-and-fixes.md`.
