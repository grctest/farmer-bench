# Stage 6 - Quality aging

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - Night passes |
| Reachable | Pass |
| Executed | Pass (source) - advanceStoredCropQuality called at Night |
| Effective | Pass (source) - regrade, sucrose decay, tare rise, capped loss |
| Observable/recoverable | Pass - storage loss in lot |
| Settled/durable | Pass (source) - one writer, zero lots dropped |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Single nightly quality writer | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | SV |
| Grain grade after aging | `src/farmbench/engine/markets.ts#grainGradeAfterAging` | SV |
| Elevator settlement grade after storage | `src/farmbench/engine/elevator.ts#settlementGradeAfterStorage` | SV |
| Moisture disposition | `#elevatorMoistureDisposition` | SV |
| Defect reveal | `#inspectionDefectReveal` | SV |
| Sale pricing uses settled lot truth | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | SV |

## Trace

- Tool: none (Night).
- Availability: stored lots.
- Handler mutation: grade, quantity, storage loss.
- Night: agronomy.
- Persisted state: storageQuality.
- Observation: storage status.
- Ledger/NAV: inventory write-down.
- Rejection/recovery: bait/clean/dispose.

## Notes

The elevator's disposition and the bin's shrink read the same persisted lot quality.
