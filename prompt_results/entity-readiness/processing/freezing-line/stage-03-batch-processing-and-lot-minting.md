# Stage 03 — Batch processing and lot minting — freezing line

**Stage verdict:** Fully functional (source-verified)

`processValueAddedBatch` draws a real valued raw lot, applies 0.97 yield to an integer kg output and mints a `VAL-LOT-*`/`VAL-BATCH-*` pair; caller price/grade keys are ignored.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Yield applied to persisted kg | `engine/value-added-processing.ts#processValueAddedBatch:681` | source-verified | PASS — `Math.round(consumedKg * yieldRatio)`, minimum 1 kg. |
| Lot/batch ids | `engine/value-added-processing.ts#processValueAddedBatch:701-703` | source-verified | PASS — `VAL-LOT-freezing-…` and `VAL-BATCH-n`. |
| Caller price/grade ignored | `tools/registry/value-added-processing.ts:70-83` | source-verified | PASS — `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` echoed in `ignoredArgs`. |
| Provenance, no minted margin | `engine/value-added-processing.ts#processValueAddedBatch:687-694` | source-verified | PASS — `NO_PROVENANCE` when source value invalid; output value = consumed value + posted labour/energy cost. |
| Duplicate lineage | `engine/value-added-processing.ts#processValueAddedBatch:594-597` | source-verified | PASS — unconditional `DUPLICATE_BATCH` on the source id (tightened 2026-11-28). |
| Daily capacity | `engine/value-added-processing.ts#processValueAddedBatch:638-654` | source-verified | PASS — `processedDayKey`/`processedTodayKgByLine`, 300 kg/day ceiling. |

## Complete trace

1. Public tool/action: `process_value_added_batch` (`domain: field_work`, `phase: 'M/A/E'`), aliases `lineId`/`line_id` and `lotId`/`lot_id`; description advertises ignored grade/price and a `redirect: ['sell_direct']` for produce lines.
2. Registration: `valueAddedToolEntries` order 145.2; no `prerequisite`; reachable when the farm owns a line and a raw lot.
3. Handler gates, in order: `UNKNOWN_ID` (line/lot), `INVALID_QUANTITY`, `DUPLICATE_BATCH`, `UNKNOWN_PRODUCT` (input alias), `WITHDRAWAL_BLOCKED` (only the consumed lot's herd), `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `NO_PROVENANCE`.
4. Engine mutation: `consumeInventoryQuantity`, append valued finished lot with `processedFromLotId`, append batch with `producedYearIndex/producedDay/shelfLifeDays`, debit `inventory` / credit `cash` for labour+energy (25¢/minute + 1,500-line energy band), stamp chain audit.
5. Scheduler/Night: none (synchronous). Persisted state/invariants: integer kg, source lineage, `VALUE_ADDED_CHAIN` audit, cash recomputed from ledger.
6. Observation/alert: tool returns cost kg and ignored-arg list; `get_value_added_status` shows the finished lot with its register price; ledger/NAV capitalises only cost, not register margin.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
