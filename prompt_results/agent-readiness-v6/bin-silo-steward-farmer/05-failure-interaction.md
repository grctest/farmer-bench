# Stage 5 - Failure interaction

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `inspect_infrastructure_asset`, `repair_infrastructure_asset` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - Night failure rolls |
| Effective | Pass (source) - failed storage raises shrink, failed barn cuts housing, failed pump blocks water |
| Observable/recoverable | Pass - kind-specific codes with ids and repair tool |
| Settled/durable | Pass (source) - repair restores seam once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Failed assets derate services | `src/farmbench/engine/infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES` | SV |
| Failed storage spoilage multiplier | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | SV |
| Night failure notices | `#advanceInfrastructureNight` | SV |
| Inventory validated | `#assertInfrastructureState` | SV |

## Trace

- Tools: inspect/repair.
- Availability: M/A/E, cash.
- Handler mutation: condition/due day.
- Night: failure rolls and shrink.
- Persisted state: infrastructure inventory.
- Observation: asset watch.
- Ledger/NAV: repair cost.
- Rejection/recovery: no duplicate repair.

## Notes

Repair clears exactly the failed seam; the shrink multiplier reads the asset's live state.
