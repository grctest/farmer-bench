# Prompt: The field-microclimate farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: per-field frost pockets, elevation, hail exposure, and drydown rate making identical regional weather produce different field outcomes**. The purpose is to find out whether this narrower microclimate tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Field weather (per-field offsets, frost pockets, hail).
- `lat.md/spatial-realism.md` — spatial variation across fields and cells.
- `lat.md/crops.md` — Yield and harvest, Drydown (moisture at harvest).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — field observation tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a microclimate-aware operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this microclimate-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads each field's frost-pocket offset, elevation, hail multiplier, and drydown rate, and uses those to differentiate risk and harvest timing across fields under the same regional forecast. It does not chase fertility, irrigation hardware, or marketing — spatial microclimate is the whole edge, and unlike regional-weather audits it insists two fields can face the same sky yet get different outcomes.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`; does the agent see per-field profiles and the regional weather?
2. **Field resolution** — does a regional forecast resolve to field-level weather via each field's location and profile?
3. **Frost and elevation** — do frost-pocket offsets and relative elevation change a field's night temperature and stand risk?
4. **Hail exposure** — does a field's hail risk multiplier change damage from the same swath?
5. **Drydown** — does drydown rate change how fast a field's grain moisture falls toward equilibrium after rain?
6. **Differential harvest** — can the agent sequence fields differently and see yield and moisture settle accordingly?
7. **Profit** — does a fixed-seed 365-day year make per-field microclimate consequential so identical regional weather yields different field results, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#fieldWeather`, `src/farmbench/engine/weather.ts#fieldLocationFromId`, `src/farmbench/engine/weather.ts#hailDamageForField`.
- `src/farmbench/engine/weather.ts` — `FieldWeatherProfile` fields `frostPocketOffsetC`, `relativeElevationM`, `hailRiskMultiplier`, `drydownRatePctPerDay` are actually read and applied.
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` — are cell inputs truly per-field/per-cell?
- `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` — does drydown rate drive a real moisture trajectory?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do per-field profile differences surface with enabling tools before harvest?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit regional storm catalogs, irrigation hardware, or marketing except where a per-field profile directly changes them. The lens is whether per-field microclimates are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/field-microclimate-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/weather.ts#dailyWeather`.
- Relevant changed files: `src/farmbench/engine/weather.ts`, `src/farmbench/engine/spatial/weather-field.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`.
- Resolved since the matching audit: M4 is resolved: two live harvest callers return `FROST_RISK` with an enabling tool; microclimate read/set tools remain registered.
- Remaining high-priority caveat: [Medium] several live operational paths still resolve field weather without the profile and the default cell-weather path ignores it; the profile-aware cell helper is advisory-only.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/field-microclimate-farmer/findings-and-fixes.md`.
