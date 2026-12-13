# Stage 9: NAV, write-down and scoring

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | Behaviour | file:line | Evidence |
|---|---|---|---|---|
| Asset NAV | `infrastructureAssetNavValueCents` | `max(0, round(registrationCost*condition/100) - (failed ? repairCost : 0))` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Aggregator | `computeDetailedNav` | adds the helper once inside the structures audit bucket | `src/farmbench/engine/scoring.ts:818-834` | source-verified |
| Basis label | `NAV_BUCKET_BASES.structures = 'basis'` | condition-scaled book basis | `scoring.ts:146` | source-verified |
| Storm write-down | `applyStructureWeatherDamage` lowers condition and `stormDamagePct` together | `infrastructure-assets.ts:1308-1465` | source-verified |
| Storage spoilage | `failedStorageSpoilageFactor` (`FAILED_BIN_SPOILAGE_STEP = 0.25`) reaches the sale side | `infrastructure-assets.ts:1190-1235`; `market-system.ts:642` | source-verified |

For a ditch, registration is 100,000 c and repair 15,000 c: at condition 100 it
carries 100,000 c; a failure at 85 carries 85,000 - 15,000 = 70,000 c; a repair
restores both. The value is written down once through one formula - no second
NAV pricer reads `field.drainage`.
Stage verdict: **fully functional**.
