# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - lot moisture, clocks, risk, prep state, capacity, failed assets |
| Observable/recoverable | Pass - alerts name enabling tools |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Storage status entry exists at order 1.6 | `src/farmbench/tools/registry/observability.ts#getStorageStatus` (line 234) | SV |
| Grain temperature is recorded or a labelled provisional assumption | `src/farmbench/tools/registry/observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C` | SV |
| Risk readout is state-derived | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` | SV |
| Bin safety gates are exposed | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | SV |
| Pest exposure view | `src/farmbench/engine/storage-logistics.ts#storagePestExposure` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Mutation: none.
- Night: shrink and risk.
- Persisted state: lots/structures/infrastructure.
- Observation: storage slice.
- Ledger/NAV: none.
- Rejection: unknown ids.

## Notes

The readout never substitutes air temperature for grain temperature.
