# Stage 4: Weather dependence

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`dailyWeather` and `REGIME_SOLAR_WIND` drive solar/wind output with regime multipliers, and `fallbackClearSkySolarMj` anchor-normalizes the fallback to the Ames anchor when no climate seam exists (`src/farmbench/engine/weather.ts#dailyWeather`; `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj`).

## Entity-specific checks

- `settlePowerExport` posts once, refuses a duplicate with a specific code, honours `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, and refuses with `GRID_DOWN` during an outage.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
