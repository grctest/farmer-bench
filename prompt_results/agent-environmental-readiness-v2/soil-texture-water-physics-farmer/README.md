# Soil-texture water physics farmer — audit index (re-run)

Audit of inherent texture-driven field capacity, wilting point, infiltration and conductivity through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-field-soil-texture-orientation.md](stage-1-field-soil-texture-orientation.md) | Texture orientation | Works; no status flag |
| [stage-2-infiltration-of-a-rain-event.md](stage-2-infiltration-of-a-rain-event.md) | Infiltration of a rain event | Broken in production |
| [stage-3-water-holding-and-stress-onset.md](stage-3-water-holding-and-stress-onset.md) | Water holding and stress onset | Works via ET deficit |
| [stage-4-trafficability-and-irrigation-decisions.md](stage-4-trafficability-and-irrigation-decisions.md) | Trafficability and irrigation | Works; physics gap |
| [stage-5-yield-and-profit.md](stage-5-yield-and-profit.md) | Yield and profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 4 current findings |

**Overall verdict:** PARTIAL — texture properties are seeded and visible, but the live settlement path ignores texture-limited infiltration, leaving the class ceiling as the only consequential effect. One former finding is fixed. Evidence: [S] source-verified, [R] runtime-probed, [A] committed-artifact. No provider invoked; nothing outside this folder written.
