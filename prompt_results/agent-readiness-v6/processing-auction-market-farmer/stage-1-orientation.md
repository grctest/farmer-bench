# Stage 1 — Orientation (partially functional)

Observation, herd status, processor queue, movement history and weight advice are exposed; slot calendar and fee previews are reachable, but the processor tool cannot target a specific herd.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_observation` (`tools/registry/observe.ts:301`), `get_herd_status` (`foundation.ts:112`), `get_processor_queue` (`tools/registry/markets.ts:1512`), `get_livestock_movements`, `manage_markets action=weight` |
| Reachable | Pass | source-verified | read-only entries; `manage_markets` phase M/A/E |
| Executed | Pass | source-verified | `manageProcessorQueue` (`markets.ts:1513`), `weightClassAdvice` (`market-rhythm.ts:155`) |
| Effective | Pass | source-verified | `processorCapacityForState`, `processorDeliverySlots` (`livestock-processing.ts:601`) |
| Observable | Partial | source-verified | queue exposes remaining capacity; no herd-selection readout in `send_to_processing` |
| Settled/durable | Pass | source-verified | movement/scheduled seams persisted |
| Repeatable | Pass | source-verified | deterministic previews |

## Trace

`get_processor_queue` description states it reads "the processor delivery queue and remaining daily slot capacity used by send_to_processing" (`markets.ts:1512`). `get_livestock_movements` exposes sale/processing history and standstill evidence. `manage_markets action=weight` returns `weightClassAdvice(weightKg, species)`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Queue and capacity observable | source-verified | `markets.ts:1512-1513` |

Finding: PA-01. No runtime probe.
