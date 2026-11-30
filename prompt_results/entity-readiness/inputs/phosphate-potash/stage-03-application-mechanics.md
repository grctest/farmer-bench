# Stage 3 — Application mechanics

**Stage verdict:** Functional with gaps
**Findings:** F-I1, F-I2
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Application helper | `fertilizer.ts#fertilizerNutrientApplication 32-66` | source-verified |
| Runoff thresholds | `soil.ts 1240-1242 / 1251-1282 via agronomy-field-weather.ts 302` | source-verified |

## Complete trace

- **Exposed:** fertilize work order
- **Reachable:** inventory + field
- **Executed:** P2O5/K2O converted to elemental P/K and applied
- **Effective:** soil pools change; runoff losses at 12/90 kg/ha thresholds
- **Observable:** status
- **Settled:** one posting
- **Repeatable:** state persists

## Fix / next step

Derive expiry from persisted lots and add a published max rate.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-I1`, `F-I2`. No runtime provider or full suite was run.
