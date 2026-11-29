# Wet-soil nitrogen loss farmer — audit index (re-run)

Audit of rainfall-driven mineralization, denitrification and nitrate leaching through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-soil-n-pool-orientation.md](stage-1-soil-n-pool-orientation.md) | Soil N pool orientation | Works |
| [stage-2-weather-driven-mineralization.md](stage-2-weather-driven-mineralization.md) | Weather-driven mineralization | Works |
| [stage-3-wet-spring-denitrification-and-leaching.md](stage-3-wet-spring-denitrification-and-leaching.md) | Denitrification and leaching | Flux live; leaching invisible |
| [stage-4-drainage-interaction.md](stage-4-drainage-interaction.md) | Drainage interaction | Works; hours gap |
| [stage-5-mass-balance-reconciliation.md](stage-5-mass-balance-reconciliation.md) | Mass-balance reconciliation | Assertion live; ledger missing |
| [stage-6-yield-and-profit.md](stage-6-yield-and-profit.md) | Yield and profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 6 current findings |

**Overall verdict:** PARTIAL — N fluxes, pool mutation, mass-balance assertion and drainage are live, but retention is advisory, leaching is invisible, and no season ledger is published. Two former findings are fixed. Evidence: [S] source-verified, [R] runtime-probed, [A] committed-artifact. No provider invoked; nothing outside this folder written.
