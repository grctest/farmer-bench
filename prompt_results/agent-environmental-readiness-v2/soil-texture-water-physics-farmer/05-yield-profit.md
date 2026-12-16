# Stage 5 - Yield and profit

## Assessment

- Texture reaches yield through water availability (ET deficit, waterlogging,
  trafficability delays) and through soil class:
  `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` is applied in
  harvest completion (`src/farmbench/engine/crop-completion.ts` line 808) and
  in observations (`observe-views.ts` lines 3164/3451, `observe.ts` lines
  1089/1644/1680). The class table (A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72
  provisional fallback) is loaded from `catalog/data/realism/grading.json`
  (lat.md/enterprise-economics.md#Varieties and soil grading).
- The class ceiling is separate from pH sufficiency, so liming cannot lift a
  class-B ceiling - a deliberate two-factor design (source-verified doc and
  table).
- No fixed-seed 365-day run was executed. The prompt's caveat: the published
  lens is a generic soil proxy and the reference seeds are unprofitable
  (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

Texture-driven decisions have a real, settled payoff: choose crops and
irrigation timing against actual water limits, and buy parcels with better
classes. The missing piece for an agent is ex-ante visibility (provenance flags,
days-to-stress, infiltration), not the physics.
