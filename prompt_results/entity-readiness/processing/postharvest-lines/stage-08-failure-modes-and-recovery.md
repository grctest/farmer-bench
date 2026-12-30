# Stage 08 — Failure modes and recovery

## Stage verdict

**Mostly pass; two gaps.** Rejections are specific, non-destructive and recoverable for insufficient lots, caller prices, stale/expired lots, lien blocks and duplicate batches. The advertised eight-line cap is unreachable through the public surface, and two returned codes are not registered in `tool-codes.ts`.

## Failure-mode matrix

| Failure mode | Trigger path | Code / data / enabling tool | State mutation | Recoverable? | Evidence | Class |
|---|---|---|---|---|---|---|
| Insufficient / unknown raw lot | `process_harvest_lot` with missing or zero lot | `UNKNOWN_ID` (no lot), `INVALID_QUANTITY` (non-positive quantity), `UNKNOWN_ID` (bad line) at `postharvest.ts:508-533, 567-570` | None; handler returns original state | Yes: supply a real non-empty lot | source-verified |
| Capacity exhausted | Partial or full daily capacity | `CAPACITY_EXCEEDED` (`postharvest.ts:611-617`); status/alerts name `process_harvest_lot` for tomorrow | None | Yes: next day or a second line | source-verified |
| Eight-line post-harvest cap | `lines.length >= MAX_POSTHARVEST_LINES` | `RECORD_CAP_EXCEEDED` at `postharvest.ts:385-387` | None | **Unreachable** via the public tool: per-kind `ALREADY_INSTALLED` and five kinds cap the set at 5 (F-06) | source-verified |
| Caller-supplied price | Caller passes `priceCents*`, `price`, `grade` to `process_harvest_lot` | Keys are not in the tool schema and the handler never reads them; sale outlets echo caller price keys in `ignoredArgs` (`market-channels.ts:983-992`, `markets.ts:1395-1406`) | None | Yes | source-verified |
| Caller-supplied grade/quantity | Not admitted | `process_harvest_lot` signature takes only `(state, lotId, lineId, clock)`; schema has no grade/quantity | None | Yes | source-verified |
| Stale / expired graded lot | Sale or labor-check on a past-expiry `-GRADED` lot | `EXPIRED_PRODUCT` (`gradedLotSaleGate`, `value-added-processing.ts:486-520`); `dispose_expired_finished_good` is the enabling tool | None at the gate; disposal removes the lot and posts a once-keyed write-off | Yes: dispose or (if not yet Night-spoiled) sell before expiry | source-verified |
| Blocked lien sale | Pledged lot | `SALE_REQUIRES_LIEN_RELEASE` in `processHarvestLot` (`postharvest.ts:539-544`) and at sale outlets; `lienSaleStatusForLot` supplies `enablingTool` | None | Yes: release/cure the lien, then retry | source-verified |
| Duplicate batch / re-grading | Second `process_harvest_lot` on an already graded/processed lot | `ALREADY_GRADED` (`postharvest.ts:549-561`) | None; graded id collision guard prevents overwriting | Yes: no further action required; sell/dispose | source-verified |
| Crop-share reservation | Lot reserved for pending crop-share | `PRECONDITION_FAILED` with `reservedCropShareQuantity` and `enablingTool: settle_crop_share` (`postharvest.ts:562-576`) | None | Yes: settle the share first | source-verified |
| Broken line / condition 0 | Structure condition 0 | `STRUCTURE_FAILED` with `conditionPct` (`postharvest.ts:522-530`) | None | Yes: repair/replace the structure | source-verified |
| Wrong unit / zero yield | Unconvertible or rounding-to-zero lot | `INVALID_UNIT` or `INVALID_QUANTITY` (`postharvest.ts:581, 603, 629`) | None | Yes | source-verified |

## Gate trace

| Trace point | Exact source |
|---|---|
| Public tools | `build_postharvest_line`, `process_harvest_lot`, `decommission_postharvest_line`, `dispose_expired_finished_good` |
| Schema | Mutation schemas do not require `lineKind`/`lotId`/`lineId`; empty calls reach the handler (F-09) |
| Registration / availability | All four entries are provider-visible in their declared phases; `decommission_postharvest_line` and `dispose_expired_finished_good` are in `operations`/`markets` |
| Handler | `crop-animal-expansion.ts:79-180`; `registry/value-added-processing.ts:326-373` |
| Engine mutation | Failure branches return the input state; no ledger posting precedes any rejection |
| Scheduler / Night | No queueing; retry is a new tool call |
| Persisted state | Rejections leave inventory, ledger, finance and seam unchanged; success paths are covered in stages 02-04 |
| Invariants | `assertStateInvariants` still runs on the returned state; duplicate structure ids trigger `INVARIANT_VIOLATION` (F-01) |
| Observation / alert | Codes are returned in the tool envelope; alerts name the next tool where available |
| Ledger / NAV | No posting on a rejection; disposal has a once-keyed ledger entry |
| Exact symbols | `processHarvestLot` (`postharvest.ts:508`), `buildPostharvestLine` (`:368`), `gradedLotSaleGate` (`value-added-processing.ts:486`), `lienSaleStatusForLot` (imported by `postharvest.ts`) |

## Findings attached to this stage

- **F-05 (Low):** `ALREADY_GRADED` (`postharvest.ts:560`) and `INVALID_UNIT` (`postharvest.ts:581, 603, 629`) are returned by a live handler but are absent from `src/farmbench/tools/tool-codes.ts` (whose header states every handler-returned code is registered and boundary-tested). Fix: add both literals or replace them with registered codes.
- **F-06 (Low):** the eight-line cap branch is unreachable (see stage 01/02).
- **F-09 (Low):** `build_postharvest_line` and `process_harvest_lot` lack `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` entries (`src/farmbench/tools/registry.ts:505-628`), so an empty call yields a domain `UNKNOWN_PRODUCT`/`UNKNOWN_ID` instead of the boundary `VALIDATION_ERROR`. Fix: add `[['lineKind','kind']]` and `[['lotId','lot_id'], ['lineId','line_id']]`.

