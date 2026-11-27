# Stage 2 — Intake and capacity

Verdict: **Not functional**. Generic batch processing consumes kg raw lots; there is no flower-bunch intake, no source cut date/stem quality capture and no over-capacity or wrong-crop refusal for flowers.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No bunch intake argument |
| Reachable | Fail | No flower lot to process |
| Executed | Fail | `processValueAddedBatch:503` requires a known raw input kind |
| Effective | Fail | No source lot/cut date persisted |
| Observable and recoverable | Fail | No `WRONG_CROP`/`LINE_FULL` notice |
| Settled and durable | Fail | No batch state |
| Repeatable and economical | Fail | No partial batch boundary |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Batch processing is live | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch:503` | Consumes a raw kg lot, charges labour, refuses duplicate live source | source-verified |
| Raw inputs are closed | `src/farmbench/engine/value-added-processing.ts#RawInputProductId` | Derived from `PROCESSING_LINES`; milk/produce kinds only | source-verified |
| Produce inputs are listed | `src/farmbench/engine/value-added-processing.ts#PRODUCE_INPUT_IDS` | `produce,potato,tomato,…,pumpkin,sugar_beet`; no flower ids | source-verified |
| Harvest lots are grain/produce | `src/farmbench/engine/harvest.ts#harvestToInventory:538` | No bunch unit or stem quality | source-verified |
| Postharvest lot intake is kg | `src/farmbench/engine/postharvest.ts#processHarvestLot:370` | kg lots, trim loss, generic grade | source-verified |
| Design intent requires source provenance | `lat.md/crop-operations.md:58` | Batches record source lot for known lines | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `process_value_added_batch` accepts a raw lot id; no flower lot id is admissible.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** `processValueAddedBatch:503` rejects unknown raw products.
4. **Engine mutation.** No flower batch created.
5. **Scheduler / Night caller.** `advanceProcessingNight:732` has no flower batch.
6. **Persisted state + invariants.** No source cut date/quality stamp.
7. **Observation / alert.** No intake notice.
8. **Ledger / NAV settlement.** No batch cost posted.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FGRD-01 and FGRD-06 (Critical/High). Fix: add a `flower_grading_line` profile with `capacityBunchesPerDay`, accept only `cut_flowers`/`sunflower_flowers` lots with engine-derived bunch quantities, and refuse wrong-crop/over-capacity deposits. See `findings-and-fixes.md`.
