# Stages 1-2: Orientation and Lines

Grouped document (brief §"Output files" allows grouping when a prompt defines many stages). Each stage keeps its own matrix rows.

## Stage 1 — Orientation

Design intent: [[lat.md/crop-operations]] ("value-added processing") says the status surface and finished-good register expose line yields, finished lots, grades and shelf life; [[lat.md/marketing-channels]] says every channel prices from engine state.

| Field | Trace |
|---|---|
| Public tool/action & schema | `get_value_added_status` (read-only, phase `*`), tools/registry/value-added-processing.ts:154-207. Args: none required. Returns `lines`, `batches`, `profiles` (= `PROCESSING_LINES`), and per-`VAL-LOT-*` `salePriceCentsPerKg`, `expectedRevenueCents`, `spoiled`, `enablingTool`. |
| Registration / availability | Registered in `valueAddedToolEntries` (tools/registry/value-added-processing.ts:73), spread into the registry (tools/registry.ts:159). No state prerequisite; `readOnly: true`. |
| Handler | `invoke` at tools/registry/value-added-processing.ts:161. |
| Engine mutation | None (pure projection). |
| Scheduler/Night caller | n/a (read tool). |
| Persisted state & invariants | Reads `extendedSystems.valueAdded.lines/batches` and `state.inventory`. |
| Observation/alert | `valueAddedAlerts` (engine/observe-alerts.ts:1965) emits `value_added:spoilage` and per-batch `value_added:pending_expiry:<id>` with `daysToExpiry`, `deadlineDay`, `enablingTool: 'sell_direct'`. Wired into `buildObservation` at engine/observe-views.ts:3425. |
| Ledger/NAV settlement | n/a |
| Source symbol | `get_value_added_status` → tools/registry/value-added-processing.ts:161; `valueAddedAlerts` engine/observe-alerts.ts:1965 |
| Evidence class | source-verified |

Result: the orientation surface is exposed, reachable and observable. It reports the register price and expected revenue and hides nothing that the sale later needs.

## Stage 2 — Lines

Design intent: [[lat.md/crop-operations]] cites `PROCESSING_LINES` as the published yield/capacity/labour/energy/shelf-life authority.

| Field | Trace |
|---|---|
| Public tool/action & schema | `build_processing_line` (phase `M/A/E`), tools/registry/value-added-processing.ts:77-94; args `kind`/`lineKind`. `process_value_added_batch` (:99-149); args `lineId`/`line_id`, `lotId`/`lot_id`, optional `packaged`. |
| Registration / availability | Both in `valueAddedToolEntries`; available in M/A/E with no extra predicate. |
| Handler | tools/registry/value-added-processing.ts:83 and :105. |
| Engine mutation | `buildProcessingLine` (engine/value-added-processing.ts:542) posts capital to `equipment`/`cash`, appends a NAV-bearing `structures` row and a `ProcessingLineState`. `processValueAddedBatch` (:619) consumes the raw lot via `consumeInventoryQuantity`, charges labour (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, :305) and energy, creates a `VAL-LOT-*` finished lot and a `ProcessingBatchState` with `shelfLifeDays`. |
| Scheduler/Night caller | `advanceProcessingNight` (engine/value-added-processing.ts:925) is called from the Night labour cycle, engine/labor-system.ts:500. |
| Persisted state & invariants | `extendedSystems.valueAdded.{lines,batches,batchSequence,processedDayKey,processedTodayKgByLine}`; caps `MAX_PROCESSING_LINES` (6, :288) and `MAX_PROCESSING_BATCHES` (24, :291); invariant in engine/state/invariants-extra.ts:850. |
| Observation/alert | Status tool (stage 1); spoilage/pending alerts. |
| Ledger/NAV settlement | Capital and transformation costs are real ledger postings (:562, :811); the line is carried in `structures` (NAV). |
| Source symbol | `PROCESSING_LINES` engine/value-added-processing.ts:55; `buildProcessingLine` :542; `processValueAddedBatch` :619 |
| Evidence class | source-verified |

Result: the published line profiles are the ones actually loaded by the build and process handlers (the process handler reads `PROCESSING_LINES[line.kind]` at :629, the status tool returns them at :167). No advisory-only constant was found.
