# Prompt: The smoke-and-bees farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: smoke days and wildfire should restrict forage and taint honey, and the audit asks whether smoke and work-window flags reach apiary health, honey grade, or pollination at all**. The purpose is to find out whether this smoke-impact model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Work windows and smoke-based restrictions.
- `lat.md/events-markets.md` — Events such as wildfire and smoke episodes.
- `lat.md/livestock.md` — Apiary forage, honey grade, and pollination.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a smoke-aware apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches smoke days and work-window flags, curtails forage-dependent work and harvest during smoke, and tries to keep honey untainted for sale. It does not run crops for sale, cattle, poultry, or greenhouses; smoke is in scope only as it could affect bees, honey, and pollination.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, observation alerts; can the agent see smoke days, work-window flags, and any forage restriction at the hives?
2. **Work-window assessment** — `workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX`; does smoke actually flag a day as restricted?
3. **Forage restriction** — does a smoke work-window flag reduce bee flight or `forageIndex` in the simulation?
4. **Honey taint** — does smoke affect `honeyGrade` or honey lots, or is taint absent from apiary quality?
5. **Wildfire events** — `createEventSystem`; do smoke/wildfire events fire and connect to anything apiary-related?
6. **Grain-only smoke damage** — `recordBinEntry` records `smoke_damaged` on grain only; does any equivalent exist for honey?
7. **Profit** — does a fixed-seed 365-day year reward avoiding smoke and punish ignoring it, or is smoke entirely inert for bees?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/work-windows.ts#workWindowForDay`, `#assessWorkWindow`, `#SMOKE_RESTRICT_INDEX` — are smoke-based restrictions computed, and who consumes them?
- `src/farmbench/engine/events.ts#createEventSystem` — do smoke/wildfire events actually fire and expose a signal the apiary can read?
- `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#forageIndex` — does either read smoke or work-window flags at all?
- `src/farmbench/engine/bin-entry.ts#recordBinEntry` — confirm `smoke_damaged` is applied to grain bins only, with no honey equivalent.
- **Frame the likely dead link as a finding to uncover**: trace whether smoke/work-window flags reach apiary health, honey grade, or pollination anywhere, or whether they terminate in work gating with no bee effect.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do smoke and work-window restrictions surface with enabling tools before the agent acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general crop smoke damage, cattle, poultry, or greenhouse systems except where a smoke flag could plausibly touch bees, honey, or pollination. The lens is whether smoke and work-window restrictions are live and consequential for the apiary.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/smoke-and-bees-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/work-windows.ts`.
- Resolved since the matching audit: the profitable smoke lens, smoke→forage→taint chain and climate-enabled work windows are resolved.
- Remaining high-priority caveat: [Medium] smoke taint and storage age accrue per tick rather than per day, in-field pollination ignores smoke and drought, and `get_apiary_quality` reports `smokeTaintPct` but no smoke index or work-window restriction.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/smoke-and-bees-farmer/findings-and-fixes.md`.
