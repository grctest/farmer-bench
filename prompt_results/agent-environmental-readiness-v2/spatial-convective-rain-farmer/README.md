# Spatial-convective-rain farmer — audit index (renewed 2026-11-30)

Audit of distance-decayed convective-rain correlation and field diversification through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-field-location-and-zones.md](stage-1-field-location-and-zones.md) | Field location and zones | Works |
| [stage-2-correlated-storm-draw.md](stage-2-correlated-storm-draw.md) | Correlated storm draw | Works; grid decay now applied |
| [stage-3-per-cell-weather-inputs.md](stage-3-per-cell-weather-inputs.md) | Per-cell weather inputs | Works; standard helper dead |
| [stage-4-diversified-versus-concentrated-exposure.md](stage-4-diversified-versus-concentrated-exposure.md) | Diversified versus concentrated exposure | Not observable |
| [stage-5-settlement-and-profit.md](stage-5-settlement-and-profit.md) | Settlement and profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 3 current findings |

**Overall verdict:** PARTIAL — field-level and grid-path correlation are now both calibrated (`cellDelta` uses `convectiveRainCorrelation`), and correlation floors are asserted. Remaining gaps: the decayed `standardCellWeatherFor` helper has no production caller, cell geometry is not observable before exposure, and the profit lens is a generic soil proxy with no profitable seed. Three former findings are resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
