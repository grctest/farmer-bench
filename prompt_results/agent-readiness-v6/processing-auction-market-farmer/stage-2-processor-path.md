# Stage 2 — Processor path (Partially functional)

`send_to_processing` books a weight-graded receivable with finite capacity and pickup settlement, but does not target a caller-specified herd.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `send_to_processing` (`markets.ts:1057`), `manage_livestock action=processor_delivery` |
| Executed | Partial | source-verified | `species=stringArg`, `headCount=numberArg` (`:1073-1075`); herd = first `find(species && head>=headCount)` (`:1101`); no `herdId` read (PA-01) |
| Effective | Pass | source-verified | `processorCapacityForState` (`:1169`), daily usage (`:1403`), species-specific pricing (`:1206-1263`), receivable booking and `removeHeadAndValue` (`:1357`) |
| Settled | Pass | source-verified | pickup clears once via `settleDueProcessing` (`market-system.ts:324`) |

## Trace

`pickupDay` is validated against daily capacity; both processor paths share `processorCapacityForState`/`processorDeliverySlots` (prompt's capacity suspicion refuted). Fees engine-derived; caller cannot mint value. The only defect is PA-01's first-match herd selection.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Shared capacity | source-verified | `markets.ts:1169`, `processorCapacityForState` |
| No herd targeting | source-verified | `markets.ts:1073-1101` |

Finding PA-01 (medium). No runtime probe.
