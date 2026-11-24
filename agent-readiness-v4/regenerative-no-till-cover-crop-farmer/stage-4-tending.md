# Stage 4 — Tending (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.4 asks that scouting, nutrient uptake, `amendmentUptakeFactor` and `amendmentWaterFactor` work, and that `graze_cover_crop` is available but **not required** for a no-livestock farm.

## Current state

**Works (source-verified, runtime not re-probed).** Amendment effects are applied per tick through `amendmentNitrogenCreditPerTick` (`src/farmbench/engine/crop-nutrients.ts:33`, `src/farmbench/engine/agronomy.ts:629`), so the soil health stack settles without a till pass (RN-14). Cover-crop competition is priced through `intercropFactor(field, clock)` until termination (`src/farmbench/engine/intercropping.ts:424-434`, consumed at `src/farmbench/engine/agronomy.ts:957`). Grazing is advertised only to herds: `src/farmbench/tools/registry/intercropping.ts:43-71` carries `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'` (RN-10). `terminate_intercrop` works standalone, so grazing is not on the critical path.

**Broken/missing.** No persona-blocking defect remains in this stage. The low-impact `grazeCoverCrop` kg/ha-vs-cm unit mismatch noted in v3 is out of scope for a no-livestock agent and was not re-probed.

## Fix

None required for this persona.

## Verdict

Tending is functional and correctly independent of livestock.
