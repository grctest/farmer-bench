# Spatial-convective-rain farmer — audit index (re-run)

Audit of distance-decayed convective-rain correlation and field diversification through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-field-location-and-zones.md](stage-1-field-location-and-zones.md) | Field location and zones | Works |
| [stage-2-correlated-storm-draw.md](stage-2-correlated-storm-draw.md) | Correlated storm draw | Standard works; grid path broken |
| [stage-3-per-cell-weather-inputs.md](stage-3-per-cell-weather-inputs.md) | Per-cell weather inputs | Partial |
| [stage-4-diversified-versus-concentrated-exposure.md](stage-4-diversified-versus-concentrated-exposure.md) | Diversified versus concentrated exposure | Not observable |
| [stage-5-settlement-and-profit.md](stage-5-settlement-and-profit.md) | Settlement and profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 5 current findings |

**Overall verdict:** PARTIAL — standard field-level correlation is live and calibrated, but the realism grid path ignores decay and the agent cannot see cell geometry before exposure. One former finding is fixed. Evidence: [S] source-verified, [R] runtime-probed, [A] committed-artifact. No provider invoked; nothing outside this folder written.
