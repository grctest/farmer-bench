# Stage 5 - Capital and NAV

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `buy_automation`, `buy_sensor`, `get_nav_breakdown` registered |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - residual capital at or below cost |
| Observable/recoverable | Pass - NAV breakdown rows |
| Settled/durable | Pass (source) - no double count |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Automation capital is a NAV bucket | `src/farmbench/engine/scoring.ts#automationCapitalCents` | SV |
| Sensor capital is a NAV bucket | `#sensorCapitalCents` | SV |
| Buckets assemble into NAV | `#assembleNav` | SV |
| Sensor residual cannot exceed cost | `src/farmbench/engine/info-sensors.ts#sensorResidualCents` | SV |
| Forced haircuts apply | `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (automation 0.6, sensors 0.5) | SV |

## Trace

- Tool: buy/sell automation and sensors.
- Availability: cash, scale.
- Handler mutation: asset records, ledger.
- Night: maintenance charges.
- Persisted state: assets bounded.
- Observation: NAV breakdown.
- Ledger/NAV: capital then residual bucket.
- Rejection/recovery: duplicate, scale, cash.

## Notes

Selling a generator clears capacity, fuel and transfer switch, so NAV cannot outlive the asset.
