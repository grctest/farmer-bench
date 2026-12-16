# Stage 2 - Cut timing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `harvest_field` registered |
| Reachable | Pass - mature, trafficable, machine/operator |
| Executed | Pass (source) |
| Effective | Pass (source) - moisture, shatter and delay losses reach the lot |
| Observable/recoverable | Pass - explain block quality split |
| Settled/durable | Pass (source) - lot mint |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Calibrated dry-down rate | `src/farmbench/engine/calibrated-weather.ts#calibratedDrydownRatePctPerDay`, `#CALIBRATED_DRYDOWN` | SV |
| Soybean shatter rule | `#soybeanShatterBushelsPerAcre` | SV |
| Moisture-coupled harvest loss | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | SV |
| Harvest grade checks moisture then test weight | `src/farmbench/engine/harvest.ts#harvestGrade` | SV |
| Wet-grain discount | `#moistureDiscountCents` | SV |
| One lot-mint choke point | `#harvestToInventory` | SV |
| Completion settles the lot | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | SV |

## Trace

- Tool: `harvest_field`.
- Availability: mature stand, trafficability, work window.
- Handler mutation: stand cleared, lot minted with moisture/grade.
- Night: agronomy.
- Persisted state: inventory lot; harvest summary.
- Observation: explain view.
- Ledger/NAV: harvest cost terms; lot value.
- Rejection/recovery: zone gates, frost override.

## Notes

Caller settings are validated; persisted weather and stand truth drive dry-down.
