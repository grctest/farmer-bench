# Stage 06 — Postharvest interaction — Freezing line

**Stage verdict:** Fully functional (source-verified)

The raw lot's persisted value/grade and the consumer withdrawal state feed the batch; only the consumed lot's herd is probed. Postharvest graded lots are priced from booked value and gated at sale.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Real raw lot drawn | `engine/value-added-processing.ts#processValueAddedBatch:596-611` | source-verified | PASS — resolves `state.inventory` by lot id, rejects non-positive quantity. |
| Input alias gate | `engine/value-added-processing.ts:612-621` | source-verified | PASS — `produce` alias set accepts only published inputs. |
| Persisted quality carried | `engine/value-added-processing.ts:771-779` | source-verified | PASS — flower source grade/storageQuality copied from persisted lot. |
| Withdrawal probe | `engine/value-added-processing.ts:622-645` | source-verified | PASS — only the consumed lot's source herd. |
| Postharvest window | `engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS:137` | source-verified | PASS — 7-day age window; graded shelf life 7 days at :155. |
| No caller label | `tools/registry/value-added-processing.ts:70-83` | source-verified | PASS — grade/price keys ignored. |

## Complete trace

1. Public tool: `process_value_added_batch` consumes the raw lot id; `process_harvest_lot` is the postharvest companion (separate registry).
2. Handler: input-id aliases validated against `PROCESSING_LINES.freezing.inputAliases` and `rawInputProductId`.
3. Engine provenance: `consumedValueCents` from source lot value; finished lot inherits `processedFromLotId`.
4. Postharvest seam: graded crop lots carry `-GRADED` suffix, dated `gradedAtYearIndex/Day`, priced by `gradedLotPriceCentsPerKg` and gated by `gradedLotSaleGate`.
5. Observation: status and `get_postharvest_status` disclose lineage and age; alerts name enabling tools.
6. Ledger: processing posts labour/energy; postharvest posts labour/utilities and its own dated write-down.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
