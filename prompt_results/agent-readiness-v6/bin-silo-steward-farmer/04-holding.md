# Stage 4 - Holding

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_storage action=aerate` |
| Reachable | Pass - lot with moisture, fan |
| Executed | Pass (source) - engine-owned exchange rate; weather from state |
| Effective | Pass (source) - lot moves toward equilibrium, fan cost posted |
| Observable/recoverable | Pass - unsupported profile refused |
| Settled/durable | Pass (source) - aeration metadata persists |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Aeration mutates lot moisture | `src/farmbench/engine/drying.ts#aerateGrainLot` | SV |
| Equilibrium moisture from air conditions | `#aerationEquilibriumMoisturePct` | SV |
| Caller weather overrides are ignored | `src/farmbench/engine/storage-logistics.ts#storageAirForDay` | SV |
| Wet clocks advance | `#advanceWetHoldingClocks` | SV |
| Heating risk predicate | `#siloHeatingRisk` | SV |
| Fan cost is a fixed rate per hour | `src/farmbench/tools/registry/storage.ts#AERATION_FAN_COST_CENTS_PER_HOUR` | SV |

## Trace

- Tool: `manage_storage action=aerate`.
- Availability: M/A/E, lot, fan.
- Handler mutation: moisture, metadata, cash.
- Night: wet clocks and shrink.
- Persisted state: storageQuality.
- Observation: status.
- Ledger/NAV: fan energy.
- Rejection/recovery: bad profile/lot.

## Notes

Repeated calls are each charged; there is no per-day airflow cap beyond the per-call hours cap.
