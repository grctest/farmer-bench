# Prompt: The flood waterlogging farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: prolonged rain ponds fields, blocks fieldwork, and drowns crops, with drainage and flood playbooks deciding recovery**. The purpose is to find out whether this flood-recovery tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Drainage (tile drainage, ponding, field reopening).
- `lat.md/weather.md` — Daily weather and prolonged rain.
- `lat.md/environmental-systems.md` — flood incidents and environmental stress.
- `lat.md/crops.md` — waterlogging damage and replant.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — drainage and emergency work orders, observation tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a flood-resilient operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this flood-resilient farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks ponding and trafficability, relies on tile drainage to reopen fields, and invokes flood incident playbooks to decide replant versus write-off. It does not chase varieties, trade grain, or run livestock — flood response is the whole edge, and it never sets a nutrient rate or a price.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Drainage and trafficability orientation** — does the agent see tile capacity, pond depth, and field access?
2. **Rainfall ponding** — prolonged rain actually ponds fields and blocks work orders.
3. **Tile drainage relief and field reopening** — drainage removes water and reopens fields for work.
4. **Flood incident playbook response** — are emergency playbooks exposed and do they actually change state?
5. **Replant or write-off** — drowned stands trigger a real replant or abandonment settlement.
6. **Profit** — does a fixed-seed 365-day year reward drainage and fast flood response?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/tile-drainage.ts#` (`dailyTileDrainageMm`, `drainedWaterloggingFactor`, `tileReopensField`) — does drainage really remove water and reopen fields?
- `src/farmbench/engine/soil.ts#` (`isTrafficable`, `soilTrafficabilityReason`) — is ponded ground actually blocked for work?
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` — are flood playbooks reachable and effective?
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` — are flood magnitudes calibrated and reachable?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do ponding, blocked fields, and playbooks surface with enabling tools before the crop is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation hardware, fertility programs, pest control, or grain marketing except where a flood or drainage decision directly changes them. The lens is whether flood and waterlogging recovery is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/flood-waterlogging-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`, `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`.
- Relevant changed files: `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/soil.ts`.
- Resolved since the matching audit: former M-1 (observation ignored persisted pond depth), L-1 (no replant advice) and the proof gap are resolved; tiled fields read persisted depth and settlement computes `pondedMm`.
- Remaining high-priority caveat: [High] the calibrated major-flood band is still unwired to settlement and `applyReplantFieldCompletion` has no production caller.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/flood-waterlogging-farmer/findings-and-fixes.md`.
