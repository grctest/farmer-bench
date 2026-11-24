# Stage 4 — Vaccination routing (v4)

## Intended behavior

`prompts/48` §3.4 requires diagnostic-driven vaccination through the disease path with real efficacy.

## Current state

**Works.** `HEALTH_TASKS.vaccinate` carries a `pathogen`, and `runHealthDiagnostic(kind:'vaccinate')` calls `vaccinateHerd` (`src/farmbench/engine/herd-health-programme.ts:180-182`), writing a real `herd.vaccinations` record that lowers Night disease introduction via `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts:56-66`, called from `livestock-tick.ts:483-496`). The `husbandry_task vaccinate` path correctly consults `vaccineEfficacy` (`src/farmbench/tools/registry/animal-care.ts:256-282`).

**Broken/missing — PHH-3 still-open (High).** The programme path calls `vaccinateHerd` directly with **no `vaccineEfficacy(state)` roll** (`herd-health-programme.ts:180-182`; no import), so a warmed fridge still permits a full-strength programme vaccination, unlike the husbandry route. PHH-13 still-open: `expiresDay`/`expiresYearIndex` are written (`livestock-disease.ts:94-105`) but never filtered. Source-verified, runtime cold-chain probe not re-probed in v4.

## Fix

Roll `vaccineEfficacy(state)` on a seed-addressed stream in `runHealthDiagnostic` and return the efficacy/effectiveness in `data`; filter expired vaccination records in `advanceHerdDisease`.

## Verdict

Vaccination is real but the two routes disagree under cold-chain stress — the programmatic route ignores the fridge.
