# Soil-texture water physics farmer — audit index (renewed 2026-11-30)

Audit of inherent texture-driven field capacity, wilting point, infiltration and conductivity through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-field-soil-texture-orientation.md](stage-1-field-soil-texture-orientation.md) | Texture orientation | Works; no status flag |
| [stage-2-infiltration-of-a-rain-event.md](stage-2-infiltration-of-a-rain-event.md) | Infiltration of a rain event | Works; hours:6 applied |
| [stage-3-water-holding-and-stress-onset.md](stage-3-water-holding-and-stress-onset.md) | Water holding and stress onset | Works via ET deficit |
| [stage-4-trafficability-and-irrigation-decisions.md](stage-4-trafficability-and-irrigation-decisions.md) | Trafficability and irrigation | Works |
| [stage-5-yield-and-profit.md](stage-5-yield-and-profit.md) | Yield and profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 2 current findings |

**Overall verdict:** PARTIAL — texture-limited infiltration now reaches live soil water (`hours: 6`), so capacity/conductivity genuinely affect water balance and ET deficit; the former flat-cap finding is resolved. Remaining gaps: provisional texture fields lack an evidence flag, and the profit lens is a generic soil proxy with no profitable seed. Four former findings are resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
