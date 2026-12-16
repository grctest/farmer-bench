# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_field_status`, `get_soil_status`, `get_soil_report`, `get_nutrient_status`, `get_nitrogen_balance` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - soil N/P/K, nitrate, organic matter, pH project from state |
| Observable/recoverable | Pass |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil status read registered | `src/farmbench/tools/registry/observability.ts` (`get_soil_status`, line 2295) | SV |
| Soil report read registered | `src/farmbench/tools/registry/observe.ts` (`get_soil_report`, line 905) | SV |
| Nitrate vs total N are separate fields | `src/farmbench/engine/soil.ts#nutrientMassBalance`, `SoilState.nitrateNitrogenKgHa` | SV |
| Mineralisation and denitrification are modelled per day | `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa`, `#dailyDenitrificationLossKgHa` | SV |
| pH quality factor is separate from soil-class yield | `src/farmbench/engine/soil.ts#phQualityFactor`; `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` | SV |
| Lime staleness has a within-horizon window | `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON` | SV |

## Trace

- Tools: read-only, phase `*`.
- Availability: no prerequisite.
- Handler mutation: none.
- Night caller: none.
- Persisted state: soil pools, pH, organic matter, compaction.
- Observation: field/soil status.
- Ledger/NAV: none.
- Rejection/recovery: unknown ids rejected.

## Notes

The reads distinguish nitrate from organic N and publish pH/lime status, which is the prerequisite for a rate decision.
