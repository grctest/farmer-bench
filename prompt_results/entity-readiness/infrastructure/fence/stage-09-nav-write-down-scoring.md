# Stage 9: NAV, write-down and scoring

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Behaviour | file:line | Evidence |
|---|---|---|---|
| Asset NAV | `max(0, round(100000*condition/100) - (failed ? 15000 : 0))` via `infrastructureAssetNavValueCents` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Aggregation | added once to the structures audit bucket | `src/farmbench/engine/scoring.ts:818-834` | source-verified |
| Storm write-down | condition and `stormDamagePct` move together | `src/farmbench/engine/infrastructure-assets.ts:1308-1465` | source-verified |
| Theft consequence | realized loss is cash, not a second fence NAV write-down | `src/farmbench/engine/farm-security.ts:86-95`, `:469-503` | source-verified |

At 100 condition the fence carries 100,000 c; a failure at 85 carries 70,000 c;
repair restores it. One formula, no parallel pricer. Stage verdict: **fully
functional**.
