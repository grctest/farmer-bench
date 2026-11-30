# Prompt: The hail-swath farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: wind-driven hail swaths — swath geometry and per-field multipliers deciding which fields are struck and how hard, rather than a uniform regional storm**. The purpose is to find out whether this narrower hail-swath tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Field weather (hail swaths, wind).
- `lat.md/spatial-realism.md` — per-field spatial variation and swath geometry.
- `lat.md/crops.md` — Yield and harvest (hail damage factors).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — field observation tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a hail-exposed spatial operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hail-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads wind direction and swath geometry, understands that some fields sit under the swath and others do not, and uses per-field exposure to decide where to focus scouting and replant effort after an event. It does not chase fertility, irrigation, or marketing — spatial hail exposure is the whole edge, and unlike a uniform-storm audit it insists that damage differ field by field.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, forecast reads; does the agent see wind direction, field locations, and a hail threat?
2. **Swath geometry** — does a hail day produce a directional swath whose path depends on wind rather than hitting every field equally?
3. **Per-field intensity** — does each field receive its own intensity based on position in the swath and its exposure multiplier?
4. **Damage** — is swath intensity converted into real stand damage via a hail damage factor, with harder-hit fields losing more?
5. **Response** — can the agent scout, replant, or file insurance on the damaged fields, with severity driving the decision?
6. **Settlement** — do field-specific hail losses flow into harvested bushels, revenue, and any claims?
7. **Profit** — does a fixed-seed 365-day year make swath placement consequential so field location changes the bottom line, or is hail cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#hailSwathIntensity`, `src/farmbench/engine/weather.ts#hailDamageForField`.
- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` — is the swath computed per day from wind and geometry?
- `src/farmbench/engine/yield.ts#hailDamageFactor` — does damage reduce realized yield?
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — is field-specific hail applied to stands and carried to harvest?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do swath threat, per-field damage, and scouting tools surface before harvest?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit flood, wind, or heat events except where they accompany the hail, and do not chase fertility or marketing. The lens is whether wind-driven, per-field hail swaths are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/hail-swath-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/events-breadth.ts#eventMagnitude`, `src/farmbench/engine/events.ts#activeHazardCount`.
- Relevant changed files: `src/farmbench/engine/events.ts`, `src/farmbench/engine/events-breadth.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: H-01 public arming and H-04 hail damage alert are resolved; the no-floor fix on out-of-swath fields remains in place.
- Remaining high-priority caveat: [High] the 0.3 background intensity floor, free microclimate repositioning and generic soil proxy lens remain.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/hail-swath-farmer/findings-and-fixes.md`.
