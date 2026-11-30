# Prompt: The manure-storage-weather farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: physical pit, lagoon and stackpile fill, winter-spread bans, overflow, haul export and finished-compost application settle real cash and nutrient value**. The purpose is to find out whether manure is simulated as stored matter rather than a notice.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md#Manure storage and valorization` — facility capacity, fill and composting.
- `lat.md/environmental-systems.md#Manure management` — per-head accrual and application records.
- `lat.md/environmental-systems.md#Manure application` — setbacks and winter-spread rules.
- `lat.md/environmental-systems.md#Waste handling` — overflow and disposal consequences.
- `lat.md/weather.md#Daily weather` — frozen and wet days that gate spreading.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?.
2. **Accrual and single debit** — does `dailyManureKg` derive volume from per-head baselines and are applications drawn once, never double-debited?.
3. **Night effects** — does the Night pass charge overflow and cure compost with booked turn labour?.
4. **Compost gates** — does finished compost pass setback and winter gates only with a state-issued variance, with a caller boolean ignored?.
5. **Export** — does `haulManure` mint an already-settled lot that bulk sale retires without a second credit?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/manure-storage.ts#registerManureFacility`, `src/farmbench/engine/manure-storage.ts#dailyManureKg`, `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` — that storage is a Night system.
- `src/farmbench/engine/manure-storage.ts#haulManure`, `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`, `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` — that export and application are exposed and single-writer.
- `src/farmbench/engine/weather.ts#dailyWeather` — that weather gates the winter spread.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/waste-system.ts#POLLUTION_RIDER_PREMIUM_RATE`.
- Relevant changed files: `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/tools/registry/manure.ts`.
- Resolved since the matching audit: even fill split, missing status fields and the hardcoded weather seed are all resolved.
- Remaining high-priority caveat: [Medium] the compost winter-spread gate still uses generator weather and status returns alert ids only.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/findings-and-fixes.md`.
