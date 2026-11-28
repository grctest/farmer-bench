# Stage 08 — Failure modes and recovery — freezing line

**Stage verdict:** Fully functional (source-verified)

The six enumerated guard paths return specific, non-destructive codes and leave state/ledger untouched.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Insufficient raw lot | `engine/value-added-processing.ts#processValueAddedBatch:589-590,603` | source-verified | PASS — `UNKNOWN_ID` / `INVALID_QUANTITY`; no mutation. |
| Six-line cap | `engine/value-added-processing.ts#buildProcessingLine:515-517` | source-verified | PASS — `RECORD_CAP_EXCEEDED`. |
| Caller price | `tools/registry/value-added-processing.ts:70-83` | source-verified | PASS — echoed in `ignoredArgs`, never applied. |
| Stale lot | `engine/value-added-processing.ts#advanceProcessingNight:825-831 / registry/market-channels.ts:667-673` | source-verified | PASS — `EXPIRED_PRODUCT` at sale; one haircut at night. |
| Blocked lien sale | `engine/market-system.ts:1129` | source-verified | PASS — `SALE_REQUIRES_LIEN_RELEASE` from lot-id guard. |
| Duplicate batch | `engine/value-added-processing.ts#processValueAddedBatch:594-597` | source-verified | PASS — `DUPLICATE_BATCH` before any cost post or lot mint. |

## Complete trace

1. Public tools: `build_processing_line`, `process_value_added_batch`, `sell_direct`/`sell_product`, `get_value_added_status`.
2. Registration/availability: all provider-visible; `sell_product` livestock-gated (VF3); phase M/A/E for actions, `*` for status.
3. Handler: each guard returns `{state, code, data}` with the original state; no partial mutation before the final success branch (cost/lot/ledger only after all checks).
4. Engine mutation on success only: consume raw lot, post transformation cost, mint finished lot, mark chain audit.
5. Scheduler/Night: no asynchronous failure path; spoilage guard makes the night pass idempotent.
6. Observation/alert/recovery: rejection codes name the next enabling tool (`release_lien`, `process_value_added_batch`, etc.); retry with a different raw lot or after a lien release works without minting cash or lots.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
