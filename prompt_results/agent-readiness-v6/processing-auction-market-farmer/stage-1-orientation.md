# Stage 1 — Orientation (Fully functional)

`get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements` and `manage_markets action=weight` disclose sale-ready head, gate clocks, capacity and weight timing.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_processor_queue` (`markets.ts:1512`), `get_livestock_movements`, `get_observation`, `manage_markets` registered |
| Reachable | Pass | source-verified | markets/livestock domains; `availableToolsForState` `registry.ts:714` |
| Observable | Pass | source-verified | `get_processor_queue` projects remaining daily slot capacity; `observe-views.ts` projects gate clocks |

## Trace

The processor queue reports capacity used by `send_to_processing`; movement history and herd status expose standstill/quarantine/withdrawal; weight advice is available. PA-01 limits targeting a specific pen but not discovery.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Slot calendar observable | source-verified | `markets.ts#get_processor_queue:1512` |
| Gate clocks observable | source-verified | `observe-views.ts` / `foundation.ts#get_herd_status` |

No new finding. No runtime probe.
