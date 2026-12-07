# Stage 1 - Orientation

Are lactation, components, SCC, tank temperature, cooler state, withdrawals and next actions visible through `get_herd_status`, `manage_dairy action=get_dairy_status` and `get_observation`?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_dairy` with `get_dairy_status` is registered (`src/farmbench/tools/registry/animal-care.ts:1930-1935,2277`); herd status is a livestock read. |
| Reachable | Pass | Requires a dairy herd; reads are phase `*`. |
| Executed | Pass | Status handler returns tank temperature, cooler capacity, dump share and bound machine (`animal-care.ts:2277`). |
| Effective | Pass | `bulkTankObservation` feeds `tankTempC` into observation (`src/farmbench/engine/observe-views.ts:2653-2676`). |
| Observable/recoverable | Pass | `enablingTool: manage_dairy` is named on blocks (`animal-care.ts:2273`). |
| Settled/durable | Pass | Reads only. |
| Repeatable | Pass | Pure reads. |

## Trace

- Public tool/action: `get_herd_status`, `manage_dairy action=get_dairy_status`, `get_observation`.
- Registration/availability: animal-care entries.
- Handler: dairy status.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: herd `scc`, `tankTempC`, bound cooler machine.
- Observation/alert: tank and SCC slices.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`.
- Evidence class: source-verified.
