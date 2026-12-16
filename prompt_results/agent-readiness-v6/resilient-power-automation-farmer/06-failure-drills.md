# Stage 6 - Failure drills

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - inspect/repair infrastructure, `get_bin_safety_status`, irrigation/housing tools |
| Reachable | Pass |
| Executed | Pass (source) - failed assets gate services at Night |
| Effective | Pass (source) - failed wells block water, barns cut housing, bins raise shrink |
| Observable/recoverable | Pass - named failed ids, kinds and repair tool |
| Settled/durable | Pass (source) - repair restores the seam |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Failed kinds are derived | `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | SV |
| Failed storage raises spoilage | `#failedStorageSpoilageFactor` | SV |
| Failed barn removes housing head | `#barnCapacityLossHead` | SV |
| Pump-dependent orders are blocked | `#pumpDependentOrdersGate`, `#applyPumpDependentOrderExposure` | SV |
| Field gate names ids and tool | `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` | SV |
| Night failures are seeded and noticed | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | SV |

## Trace

- Tools: inspect/repair, status.
- Availability: M/A/E, cash for repair.
- Handler mutation: condition, due day, blocked services.
- Night: failure rolls and shrink.
- Persisted state: infrastructure inventory validated.
- Observation: service status and notices.
- Ledger/NAV: repair cost.
- Rejection/recovery: repair restores; no duplicate charge.

## Notes

The failure-to-service mapping is explicit per kind; a repair clears exactly the seam that failed.
