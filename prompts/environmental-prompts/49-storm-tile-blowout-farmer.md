# Prompt: The storm-tile-blowout farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: storm-driven tile blowouts and erosion** whose edge is keeping drainage capacity intact when wind and heavy rain hit. The purpose is to find out whether this narrower drainage-resilience tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Drainage, tile capacity, and repairs.
- `lat.md/weather.md` — Field weather, storms, and heavy rain.
- `lat.md/crops.md` — Soil, erosion, and waterway sediment loss.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — drainage and repair tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, field weather and drainage, work orders, and the public tool surface are supposed to work, and what a drainage-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this well-drained farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches storm risk for blowout probability, suffers real capacity loss when drains blow out, repairs them, and accounts for sediment leaving waterways. It does not chase crop marketing, livestock, or energy — drainage integrity is the whole edge, and this audit specifically tests whether storms cause real capacity loss and repair orders or only advisory notices.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see tile condition, drainage capacity, and sediment status?
2. **Storm signal** — `stormTileBlowoutProbability`, `tileBlowoutProbability`; does a storm raise real blowout risk?
3. **Blowout** — `applyTileBlowout`; does a blowout actually reduce drainage capacity?
4. **Repair** — `repairTileBlowout`; can the agent order repairs that restore capacity at a cost?
5. **Nightly wiring** — is blowout evaluated each night in the agronomy loop, not just on demand?
6. **Sediment** — `waterwaySedimentLossKgHa`; are erosion losses settled with real consequences?
7. **Profit** — does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/tile-drainage.ts#` (`tileBlowoutProbability`, `stormTileBlowoutProbability`) — is storm-linked risk real?
- `src/farmbench/engine/tile-drainage.ts#` (`applyTileBlowout`, `repairTileBlowout`) — do blowout and repair mutate capacity?
- `src/farmbench/engine/tile-drainage.ts#` (`effectiveDrainageCoefficientMmPerDay`, `waterwaySedimentLossKgHa`) — are capacity and sediment quantified?
- `src/farmbench/engine/agronomy.ts` — is nightly blowout wiring present and reachable from the season loop?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do drainage and blowout states surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient recommendations, pest control, or marketing except where a drainage decision directly changes them. The lens is whether storm blowouts and sediment loss are live and consequential, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#runoffForField`.
- Relevant changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry/infrastructure.ts`.
- Resolved since the matching audit: the sediment-loss finding is resolved: settlement now consumes conveyance-aware loss and debits soil for real yield drag.
- Storm path calibration (remediation): the storm gate (`STORM_RAIN_MM` = 25, `STORM_WIND_MS` = 12) is reachable across the documented seeds; e.g. seed 1 fires a blowout on day 64 and seed 5 on day 211. A blowout queues a `repair_tile` work order (via `planOperation` + `createWorkOrder`) and `repair_tile` restores 90% of design condition.
- Remaining high-priority caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer/findings-and-fixes.md`.
