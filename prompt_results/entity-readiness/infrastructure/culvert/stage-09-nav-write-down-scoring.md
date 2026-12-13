# Stage 9: NAV, write-down and scoring

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Behaviour | file:line | Evidence |
|---|---|---|---|
| Asset NAV | `max(0, round(100000*condition/100) - (failed ? 15000 : 0))` via `infrastructureAssetNavValueCents` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Aggregation | added once to the structures audit bucket in `computeDetailedNav` | `src/farmbench/engine/scoring.ts:818-834` | source-verified |
| Storm write-down | condition and `stormDamagePct` fall together | `src/farmbench/engine/infrastructure-assets.ts:1308-1465` | source-verified |
| Storage spoilage | `failedStorageSpoilageFactor` reaches the sale side (bin/silo only) | `infrastructure-assets.ts:1190-1235`; `src/farmbench/engine/market-system.ts:642` | source-verified |

A culvert at condition 100 carries 100,000 c; a failure at 85 carries
`85,000 - 15,000 = 70,000` c; a repair restores both. One formula, one
aggregator, no second NAV pricer. Stage verdict: **fully functional**.
