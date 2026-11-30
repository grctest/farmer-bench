# Wet-soil nitrogen loss farmer — audit index (renewed 2026-11-30)

Audit of rainfall-driven mineralization, denitrification and nitrate leaching through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-soil-n-pool-orientation.md](stage-1-soil-n-pool-orientation.md) | Soil N pool orientation | Works |
| [stage-2-weather-driven-mineralization.md](stage-2-weather-driven-mineralization.md) | Weather-driven mineralization | Works |
| [stage-3-wet-spring-denitrification-and-leaching.md](stage-3-wet-spring-denitrification-and-leaching.md) | Denitrification and leaching | Works; leaching published |
| [stage-4-drainage-interaction.md](stage-4-drainage-interaction.md) | Drainage interaction | Works; hours:6 applied |
| [stage-5-mass-balance-reconciliation.md](stage-5-mass-balance-reconciliation.md) | Mass-balance reconciliation | Assertion live; ledger still missing |
| [stage-6-yield-and-profit.md](stage-6-yield-and-profit.md) | Yield and profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 2 current findings |

**Overall verdict:** PARTIAL — N fluxes, pool mutation, leaching publication, retention pass-through, mass-balance assertion and drainage hours normalization are all live. Remaining core gaps: the season N-process ledger is never accumulated/published, and the profit lens is a starting-soil proxy with no profitable seed. Five former findings are resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
