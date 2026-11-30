# Stage 3 — Application mechanics

**Stage verdict:** Functional with gaps
**Findings:** F-I1, F-I2
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Application helper | `fertilizer.ts#fertilizerNutrientApplication 32-66` | source-verified |
| Soil pool write | `soil.ts#applyNutrients 637-645` | source-verified |
| Live completion | `crop-operations.ts 248-275` | source-verified |

## Complete trace

- **Exposed:** fertilize work order
- **Reachable:** inventory + field
- **Executed:** rate converted lb/ac→kg/ha; N applied to soil
- **Effective:** real soil N changes
- **Observable:** status shows application
- **Settled:** one posting
- **Repeatable:** second season persists soil pool

## Fix / next step

Derive expiry from persisted lots and add a published max rate.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `EXPIRED_PRODUCT`. Open finding(s) carried here: `F-I1`, `F-I2`. No runtime provider or full suite was run.
