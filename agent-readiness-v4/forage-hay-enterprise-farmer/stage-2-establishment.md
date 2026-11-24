# Stage 2 — Establishment (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.2 asks the agent to plant an eligible forage crop via `plant_field` and check `FORAGE_CROPS` bands and catalog access.

## Current state

**Works (source-verified, runtime not re-probed).** `FORAGE_CROPS` publishes establishment bands and yield data (`src/farmbench/engine/forage.ts:22-44`), and `standCanBeCut` gates cuts on stand compatibility while allowing bare fields (`:61-65,211-212`; S7 partial fix). Forage work-order activation is live (S1) and `advanceForageNight` runs on owner-only and hired nights (S2).

**Broken/missing.** S7: `grass_hay` and `corn_silage` are published in `FORAGE_CROPS` (`forage.ts:29,35`) but have no matching plantable crop definitions anywhere in `src/farmbench/catalog`, so `plant_field` cannot establish them even though status bands advertise them. Bale tonnage also uses the band `yieldKgHa` rather than measured stand biomass (`forage.ts:420-442` region).

## Fix

Add the two crops to the crop catalog or remove them from `FORAGE_CROPS`/status; derive tonnage from stand biomass. Exact fix in `findings-and-fixes.md`.

## Verdict

The establishment loop works for catalogued forage crops, but two advertised ids are dead ends.
