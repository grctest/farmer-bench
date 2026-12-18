# Stage 3: Batch processing and lot minting

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | `process_value_added_batch`, action same, domain `field_work`, phase `M/A/E`; keys `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`; caller grade/price echoed as ignored | `tools/registry/value-added-processing.ts:108-176`, `:159-164` |
| Reachable | Needs an installed line, a positive-valued raw `milk` kg lot, remaining daily capacity, cash for costs | `engine:887-1038` |
| Executed | Consumes the real lot via `consumeInventoryQuantity`; mints `VAL-LOT-…` and `VAL-BATCH-…` ids | `engine:1050-1062`; `storage-logistics.ts:873-917` |
| Effective | `outputKg = floor(consumedKg × 0.11 × 1000)/1000`; caller cannot set quantity or price | `engine:1011`, `:892` signature |
| Observable | Result reports batch id, cost, processed/output kg, remaining source qty/kg and capacity | `engine:1165-1188` |
| Settled | Transformation cost posted `inventory` debit / `cash` credit and capitalised into finished lot value | `engine:1086-1105`, `:1047-1048` |
| Repeatable | **No idempotency key** — retry can mint a second batch (F-03) | `engine:887-893`, `ProcessingBatchState:577-596` |

## Complete trace

- **Public tool / action & schema:** `process_value_added_batch` (order 145.2, `field_work`, `M/A/E`); description names the enabling raw input path (`manage_livestock action:collect, product=milk, unit=kg`). Aliases `line_id`, `lot_id`, `packaged`; `VALUE_ADDED_HANDLER_ARG_KEYS:240`. Provider schema filters caller price/grade aliases (`input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`); handler echoes supplied `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` in `ignoredArgs` (`registry/value-added-processing.ts:159-164`).
- **Registration & availability:** single entry in `valueAddedToolEntries`; no placeholder; phase `M/A/E`; no domain prereq. `availableToolsForState` admits it normally.
- **Handler:** resolves ids, first runs `disposeRefusedLotForProcessing` for refused fruit/flower lots (`:121-130`), then calls `processValueAddedBatch` (`:132-138`); on failure returns the original state with `code` (plus `EXPIRED_PRODUCT` → `dispose_expired_finished_good` hint, `:146-148`).
- **Engine mutation** (`engine:887-1190`): guard order — unknown line `UNKNOWN_ID` (`:896`), unknown lot `UNKNOWN_ID` (`:899`), expired graded source refused (`:903-908`), non-positive quantity (`:909`), non-finite/invalid kg (`:918-920`), input-product mismatch `UNKNOWN_PRODUCT` (`:921-930`), withdrawal `WITHDRAWAL_BLOCKED` (`:940-949`), capacity `CAPACITY_EXCEEDED` (`:960-970`), batch cap `RECORD_CAP_EXCEEDED` (`:972-974`), whole-unit capacity math (`:975-1010`), zero output `INVALID_QUANTITY` (`:1011-1018`), insufficient cash `INSUFFICIENT_FUNDS` (`:1029-1031`), no provenance `NO_PROVENANCE` (`:1036-1038`). Then `consumeInventoryQuantity` performs the real draw (`:1050-1054`), `nextSequenceAfter('VAL-BATCH', …)` mints ids (`:1055-1062`), and a `processed_cheese` kg lot is appended (`:1112-1131`). Daily capacity is tracked under `processedDayKey = ${year}-${day}` (`:955-959`, `:1143-1153`).
- **Scheduler / Night caller:** none — synchronous tool mutation. The chain-audit record marks duty complete (`recordChainAudit`, `:1109-1164`).
- **Persisted state & invariants:** `ProcessingBatchState` fields and `batchSequence` high-water mark (`:669-678`); `assertValueAddedState` caps batches at 24, checks unique ids, valid produced day, sequence monotonicity (`invariants-extra.ts:981-1008`); inventory id uniqueness at `state/invariants.ts:1374-1377`.
- **Observation / alert:** result carries `outputKg`, `sourceLotId`, `remainingCapacityKg`; `get_value_added_status` lists batches with age/shelf-life/spoilage (stage 7).
- **Ledger / NAV settlement:** `outputValueCents = consumedValueCents + weanedPremium + totalCostCents` (`:1039-1048`); cost posted to `inventory`/`cash` (`:1086-1105`); cash recomputed (`:1133-1136`).
- **Exact source symbol:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `#consumeInventoryQuantity` (`storage-logistics.ts`), `#nextSequenceAfter` (`core/ids.ts`).

## Notes

- F-01 (prior) / current **F-02 (Medium):** finished grade is `profile.grade` (`artisan`) for cheese; only flower sources carry source grade (`:1120-1125`). Source *value* does flow, so no money is minted.
- **F-03 (Medium):** no once key; batch ids are unique but repeated calls consume further quantity.
- **F-06 (Low):** unknown line and unknown lot both return bare `UNKNOWN_ID` (`:896`, `:899`).
- Raw milk reachability: the `standard` opening has no dairy herd/parlor (`engine/scenario.ts`, `state/opening-scenarios.ts`); the agent must `buy_livestock` 6–40 `dairy_cow`, buy a `milking_parlor` (or serviced robot), water system and bulk tank before `manage_livestock action:collect` mints a positive-valued kg `milk` lot (`registry-livestock.ts:1589-1604,1925-1930,1772-1783`). This is a real capital prerequisite, not a hidden state block; it is not runtime-probed.
