# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty defined | `FLOWER_CUT_SPECIALTY = {id:'flower_cutter', minSkill:0.6}` (`src/farmbench/engine/labor.ts:13-17`) and `WORKER_SPECIALTIES.flower_cutter` (`src/farmbench/engine/workforce.ts:39-46`) | source-verified |
| Per-cut rates published | `FLOWER_CUT_HOURS_PER_ACRE` cut_flowers 12, sunflower_flowers 8 (`labor.ts:19-22`) | source-verified |
| PPE gate | `flowerCutPPEStocked` required by `postFlowerCutLabour` (`labor.ts:280-287`) | source-verified |

## Trace

- Tool: flower harvest work order
- Symbols: `FLOWER_CUT_SPECIALTY`, `postFlowerCutLabour`
- Class: source-verified

## Assessment

Pass: the constants and posting exist.
