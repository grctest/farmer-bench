# Prompt: The frost-chain farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: the full frost chain — stand kill, harvest-grade gates, forecast arming, protection capacity, and a structural buffer**. The purpose is to find out whether this narrower frost-chain tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Planting timing and weather losses (frost kill), Yield and harvest (grade).
- `lat.md/weather.md` — Field weather (frost, forecasts).
- `lat.md/land-water.md` — Irrigation hazards and frost (protection arming, tender crops).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — water/frost and observation tools with schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a frost-managed operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this frost-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent respects frost-tender planting gates, arms protection from forecasts before cold nights, works within protection capacity, and relies on structural buffers only where they exist. It does not chase fertility, drainage, or marketing — the full frost chain is the whole edge, and unlike a single-gate audit it follows kill, grade, arming, capacity, and buffer together.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, forecasts; does the agent see frost-tender crops, stage, and forecast night lows?
2. **Planting gate** — does the frost-tender planting gate actually block or condition sowing, with the crop list reachable?
3. **Stand kill** — does a frost event kill tender stands through a real factor that mutates the stand, not just a notice?
4. **Harvest-grade gate** — does frost before harvest downgrade grade and price through a real gate at settlement?
5. **Forecast arming** — can the agent arm protection ahead of a cold night, and does the night advance consume it correctly?
6. **Capacity and buffer** — are protection capacity limits and any structural frost buffer real, bounded, and effective?
7. **Profit** — does a fixed-seed 365-day year reward correct frost chaining and punish missed arming, or is the whole chain cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `src/farmbench/engine/weather.ts#frostHarvestGate`.
- `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`, `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `src/farmbench/engine/water-rights.ts#frostProtectionOutcome`.
- `src/farmbench/engine/water-operations.ts#armFrostProtection`, `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`.
- `src/farmbench/engine/protected-cultivation.ts#frostBufferC` — is the structural buffer real and capped?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do frost forecasts, gates, arming state, and capacity surface with enabling tools before damage occurs?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general irrigation infrastructure, drainage, fertility, or marketing except where a frost decision directly changes them. The lens is whether the full frost chain — kill, grade, arming, capacity, and buffer — is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/frost-chain-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/water-operations.ts#MAX_FROST_ARMS_PER_NIGHT`, `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `src/farmbench/engine/water-rights.ts#PLANTING_FROST_HARDINESS_C`, `src/farmbench/engine/water-rights.ts#MAX_FIELD_SETBACK_M`.
- Relevant changed files: `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`.
- Resolved since the matching audit: C-04 is resolved by a per-night arm cap; C-05 is now fully resolved - the harvest and kill gates all read the single `FROST_CROP_HARDINESS_C` table, and both harvest call sites pass the field buffer.
- Remaining high-priority caveat: [High] the guard is stamped for the night it resolves while agronomy reads the previous night's guard, the survival factor is an unconditional quality penalty, `frostHarvestGateForField` still has no production caller, and arm records are never pruned.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/frost-chain-farmer/findings-and-fixes.md`.
