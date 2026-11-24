# Stage 4 — Planting and tending (v4)

## Intended behavior

`prompts/07-greenhouse-specialty-crop-farmer.md` §3.4 require `plant_field`, `manage_greenhouse scout` with noisy sticky cards, `manage_greenhouse beneficials`, pest pressure and label/REI gates — with the structure's frost buffer protecting under-cover work.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/tools/registry/greenhouse.ts` registers `scout` and `beneficials` with schemas; `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse:202` now posts a `GREENHOUSE_SCOUT_COST_CENTS` fee (`costCents` at `:241`) — **G8 fee half FIXED**. `src/farmbench/engine/beneficials.ts#beneficialFieldFactor:129` now takes an optional `pestId` and delegates to the pest-specific `beneficialSuppression` (`:155-182`) — **G10 FIXED**. `greenhouseDiseaseFactor` reaches `fieldPestQuality` via `src/farmbench/engine/agronomy.ts` (G7 fixed). Protected yield factors are clamped in `agronomy.ts`/`phenology.ts` (G1 fixed).

**Broken/missing.** G8 residual: sticky counts are derived from `uniform(seed,'imagery',…)` (`greenhouse-climate.ts:217`) with no hidden under-cover pressure field and an undocumented 3-day cooldown (`:180-186`). G9 (Medium, still-open/partial): the **planting** frost gate is fixed — `src/farmbench/engine/water-rights.ts#frostPlantingGate:784-802` accepts `protectedBufferC` and `src/farmbench/tools/registry-work-order-planting.ts:794-814` passes `frostBufferC(field)` — but the **harvest** gate call at `src/farmbench/tools/registry-work-order-harvest.ts:228-234` still passes no `protectedBufferC` even though `src/farmbench/engine/weather.ts#frostHarvestGate:1082-1100` accepts it. Under-cover harvest can still be blocked by open-field frost.

## Fix

Pass `frostBufferC(field)` from `registry-work-order-harvest.ts` into `frostHarvestGate`; add a hidden seeded under-cover pressure field, derive the noisy count from it, emit a release alert and document the cooldown.

## Verdict

Planting under cover is now frost-aware; harvest is not, and scouting still lacks hidden pressure.
