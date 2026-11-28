# Stage 1 — Orientation (Fully functional)

`get_herd_status`, `manage_dairy action=get_dairy_status` and `get_observation` disclose lactation, SCC, tank temperature, cooler state and withdrawals.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_herd_status`, `manage_dairy`, `get_observation` registered once |
| Reachable | Pass | source-verified | dairy/livestock domains; `availableToolsForState` `registry.ts:714` |
| Observable | Pass | source-verified | herd status projects lactation, minerals, withdrawal (`foundation.ts:322-338`); dairy status projects tank state |

## Trace

`get_dairy_status` reads persisted `herd.tankTempC`, cooler state and lactation day; `get_observation` projects SCC/cull quality. No single threshold table is published (MC-03), but the state itself is readable.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Tank/lactation observable | source-verified | `foundation.ts#get_herd_status`, `manage_dairy` status handler |

Finding MC-03 (low, threshold drift). No runtime probe.
