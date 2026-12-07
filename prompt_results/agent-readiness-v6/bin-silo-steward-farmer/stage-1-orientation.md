# Stage 1 - Orientation

Storage, infrastructure and bin-safety reads must expose moisture, wet-holding
clocks, heating/mycotoxin risk, prep state, capacity, failed assets and the next
enabling tool.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_storage_status` (`src/farmbench/tools/registry/observability.ts:228`), `get_infrastructure_status` (`src/farmbench/tools/registry/infrastructure.ts:364`), `get_bin_safety_status` (`:454`). |
| Reachable | pass | Read-only; no phase lock. |
| Executed | pass | Handlers project persisted lot/structure state. |
| Effective | pass | Risk readout derives heating from moisture/hours. |
| Observable/recoverable | pass | `enablingTool` names `manage_storage` when action is needed (`infrastructure.ts:493`). |
| Settled/durable | n/a | Read stage. |
| Repeatable/economical | n/a | No cost. |

## Trace

- Public tool/action and schema: `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`.
- Registration/availability: provider-visible reads.
- Handler: `src/farmbench/tools/registry/observability.ts` storage entry; infrastructure entries.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: lot moisture, wet-holding hours, structure flags.
- Observation/alert: `src/farmbench/engine/observe-views-slices.ts:109-206` builds bin occupancy and heating flags.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (`:1340`), `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` (`:142`).
- Evidence class: source-verified.

## Notes

Occupancy is normalized with `rootQuantityCwt` (`observe-views-slices.ts:109-114`),
so bins holding different units report a coherent fill fraction. Heating reads
`grainStorageRiskReadout` per lot and surfaces an enabling tool
(`observe-views-slices.ts:205-206`).
