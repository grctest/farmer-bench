# Stage 1 - Soil class orientation

## What works (source-verified)

- Each field carries `soilClass` (A+, A, B+, B, C from the parcel catalog,
  `src/farmbench/catalog/data/parcels.json`) and `stoneLoad` seeded from
  texture (`src/farmbench/engine/soil-grading.ts#initialStoneLoadForTexture`
  called from `src/farmbench/engine/scenario.ts`), plus compaction and lime
  stamps.
- `get_soil_report` and `get_field_status`
  (`src/farmbench/tools/registry/observability.ts`) publish soil class,
  compaction, stone load, lime status and the implied multipliers
  (`soilClassYieldMultiplier` at observe.ts lines 1089/1644/1680).
- `SOIL_CLASS_YIELD_MULT` is catalog-backed from
  `catalog/data/realism/grading.json` with a provisional fallback (A+ 1.0,
  A 0.97, B+ 0.92, B 0.85, C 0.72, unknown 1).

## Gaps for an agent

- The class is published, but the *ceiling* framing ("no amount of lime or N can
  lift this") is only implicit in the separate multipliers; there is no single
  readout that says which yield losses are inherent versus remediable
  (Low).
- Texture and class are independent at opening (always loam texture, varying
  class), which can mislead an agent into treating a C-class field's physical
  water behaviour as identical to an A field's (Low; see the texture audit).

## Verdict

**Exposed and functional** for class, compaction, stones and lime status.
