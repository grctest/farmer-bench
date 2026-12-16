# Stage 4 - Aeration and equilibrium

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_storage action=aerate` registered |
| Reachable | Pass - lot with moisture, airflow hours |
| Executed | Pass (source) - engine-owned exchange rate; caller weather ignored |
| Effective | Pass (source) - lot moisture moves toward equilibrium |
| Observable/recoverable | Pass - `VALIDATION_ERROR`, unsupported profile refusal |
| Settled/durable | Pass (source) - fan cost posted, metadata persisted |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Aeration mutates the lot with bounded airflow hours | `src/farmbench/engine/drying.ts#aerateGrainLot`, `#AERATION_MAX_AIRFLOW_HOURS_PER_CALL` | SV |
| Equilibrium moisture is humidity/temperature derived | `#aerationEquilibriumMoisturePct` | SV |
| Exchange rate is engine-owned, not caller | `src/farmbench/tools/registry/storage.ts:1698-1706` (`AERATION_EXCHANGE_RATE_PER_HOUR`) | SV |
| Storage air ignores caller temperature/humidity overrides | `src/farmbench/engine/storage-logistics.ts#storageAirForDay` | SV |
| Aeration metadata persists | `#withAerationMetadata` | SV |
| `resolveAerationHumidity` has no production caller | `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity` (grep: definition only) | SV |

## Trace

- Tool: `manage_storage action=aerate` (M/A/E).
- Availability: lot in storage, fan, moisture.
- Handler: `aerateGrainLot`.
- Night: not needed; synchronous.
- Persisted state: lot moisture, aeration metadata, storageQuality.
- Observation: storage status.
- Ledger/NAV: fan cost per hour (120 cents) posted.
- Rejection/recovery: unsupported profile refused with a path.

## Notes

`V31-01` is Low: `resolveAerationHumidity` is exported and documented but unused; `storageAirForDay` is the live humidity resolver.
