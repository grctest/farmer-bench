# Stage 3 — Batch processing and lot minting

## Verdict

Partial (source-verified). The curing path consumes a real raw kg lot, applies 0.72 yield and 22 min/kg labour plus 540¢/kg energy, mints a `processed_curing` lot with `VAL-BATCH-…`/`VAL-LOT-…` ids, and does not read a caller price, grade or quantity. Six of ten advertised inputs are unreachable (F-01) and the call has no idempotency key (F-07).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `process_value_added_batch` (phase `M/A/E`, `field_work`; schema carries `line_id`, `lot_id`, `packaged` + generated common keys) | `valueAddedToolEntries` order 145.2; no predicate | `process_value_added_batch` | `processValueAddedBatch` | synchronous; per-day capacity counter | `ProcessingBatchState` persisted with id, lineId, outputLotId, sourceLotId/sourceProductId/sourceGrade/sourceValueCents, `sourceWithdrawalUntilTick`, dates, `shelfLifeDays`, `spoiled`, `processedKg`, packaging; `assertValueAddedState` bounds batch count (24), sequence, per-line kg ≤ 90 | `get_value_added_status` / `valueAddedObservation` show batch age, shelf life, output kg/value; `get_value_added_status` shows lot register price | debit `inventory`, credit `cash` for labour+energy+packaging; once key `VALUE-ADDED-COST:${batch.id}` | `src/farmbench/tools/registry/value-added-processing.ts:116-190`; `src/farmbench/engine/value-added-processing.ts:945-1285` | source-verified | Pass with F-01/F-07 caveats |
| Reachable | owned `curing` line + raw kg lot + cash | `processValueAddedBatch` requires an owned line, an existing positive lot, accepted input, no expired graded lot, no hold/residue/quarantine, no lien, no unsound grade, no blocking withdrawal, remaining daily kg, room under the 24-batch cap, and enough cash | handler then engine | refuses `UNKNOWN_ID`, `INVALID_QUANTITY`, `UNKNOWN_PRODUCT`, `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `EXPIRED_PRODUCT`, `SALE_REQUIRES_LIEN_RELEASE`, `UNSOUND_LOT`, `WITHDRAWAL_BLOCKED`, plus the unregistered `RESIDUE_HOLD_ACTIVE`/`NO_PROVENANCE` (F-04) | n/a | every refusal returns the original state; graded/sold paths untouched | status reports remaining capacity | no posting on refusal | `value-added-processing.ts:945-1050` | source-verified | Pass (F-04 caveat) |
| Input mapping | `rawInputProductId`, `curing.inputAliases`, `rawLotQuantityKg` | `pork`/`lamb`/`graded-carcass`/`meat-chicken` map to `meat`; units `kg`/`lb`/`cwt` convert; `head` returns 0 | `processValueAddedBatch` | `sourceQuantityKg = rawLotQuantityKg(unit, quantity, productId)` | n/a | `RAW_UNIT_KG` = { kg:1, lb:1/2.2046, cwt:100/2.2046 } | n/a | n/a | `value-added-processing.ts:216-286` | source-verified | **Fail for 6 advertised aliases (F-01)** |
| Yield and capacity | `batchKg = min(sourceKg, remainingKg)`; `outputKg = floor(consumedKg × 0.72 × 1000)/1000` | `curing` capacity 90 kg/day, yield 0.72 | `processValueAddedBatch` | `consumeInventoryQuantity` consumes the exact source units; output lot quantity is `outputKg` kg; `processedTodayKgByLine[lineId]` capped at 90 | Night does not process; the day key resets naturally | invariant: finite, ≥0, ≤90 per line | status/observation report used/remaining kg | only transformation cost crosses the ledger; no register margin enters NAV at booking | `value-added-processing.ts:1040-1100, 1205-1260` | source-verified | Pass |
| Caller cannot set price/grade/quantity | schema includes `grade`, `priceCents`, `priceCentsPerKg`, `valueCents`, `quantity` | handler reads none; phone echo only for grade/price keys in `ignoredArgs` | `process_value_added_batch` | output grade from `profile.grade` unless source downgraded (keeps source grade) or flower; output value from `source.valueCents × gradeMultiplier` + costs | n/a | batch records `sourceGrade`/`sourceValueCents` | status shows output grade and value | no caller mark reaches the ledger | `tools/registry/value-added-processing.ts:146-190`; `value-added-processing.ts:1105-1150` | source-verified | Pass (F-09 note for `quantity`) |
| Idempotency | no request key | no guard | `processValueAddedBatch` | a replay may consume the next chunk of the same lot and mint a new batch | n/a | `batchSequence` retained; ids unique | status shows both batches | a replay posts a second transformation cost | `value-added-processing.ts:1130-1145` | source-verified | **F-07 (Medium)** |

## Trace narrative

1. **Dispatch.** `process_value_added_batch` reads `lineId`/`line_id` and `lotId`/`lot_id`. It validates the line is owned first (no side effect on a bad line id), then checks the refused-fruit/flower disposal shim, then checks `packaged`, then calls `processValueAddedBatch`.
2. **Engine intake.** `processValueAddedBatch` resolves the line profile, finds the raw lot, and enforces: positive quantity; graded-lot expiry gate; hold/quarantine/residue gate; lien gate; unsound-grade gate; positive kg quantity; accepted input alias; no active withdrawal; non-zero daily capacity; batch cap; positive consumable units and output; positive source book value.
3. **Units.** A raw meat lot created by `manage_livestock collect unit=kg` is booked in `kg` (the quantity is converted from the catalog lb pool by `/ LB_PER_KG`), so `rawLotQuantityKg` returns the kg quantity directly. A `lb` or `cwt` lot converts cleanly too. Head-priced aliases (`beef-calf`, `cull-cow`, `spent-hens`) resolve to 0 kg and cannot be processed (F-01).
4. **Yield and costing.** Consumes `min(sourceKg, remainingKg)`; `outputKg = floor(consumedKg × 0.72 × 1000)/1000`; labour = `consumedKg × 22 × 25¢`; energy = `consumedKg × 540¢`; optional packaging `consumedKg × 3¢`. Requires positive source value (`NO_PROVENANCE` otherwise — F-04).
5. **Minting.** `VAL-BATCH-<seq>` and `VAL-LOT-<lineId>-<year>-<day>-<seq>`; batch persists lineage, `sourceGrade`, `sourceValueCents`, `sourceWithdrawalUntilTick`, dates, `shelfLifeDays` (90, or 97 packaged), `spoiled: false`, `processedKg` and optional packaging.
6. **Ledger.** Debit `inventory`, credit `cash` for the transformation cost with once key `VALUE-ADDED-COST:${batch.id}`; raw-to-made value stays inside the inventory asset account, and no register-price margin enters NAV at booking.
7. **Observation.** `get_value_added_status` re-derives age/effective shelf life; `valueAddedObservation` exposes the batch and finished lot.

## Failure paths

| Condition | Code | State effect |
|---|---|---|
| Unknown line or lot | `UNKNOWN_ID` | None |
| Zero/negative source quantity | `INVALID_QUANTITY` | None |
| Head-priced alias converted to 0 kg (F-01) | `INVALID_QUANTITY` | None |
| Product not accepted by the line | `UNKNOWN_PRODUCT` | None |
| Daily 90 kg exhausted | `CAPACITY_EXCEEDED` | None |
| 24 active batches | `RECORD_CAP_EXCEEDED` | None |
| No booked source value | `NO_PROVENANCE` | None, **but unregistered → HARNESS_ERROR (F-04)** |
| Cash below transformation cost | `INSUFFICIENT_FUNDS` | None |
| Hold/quarantine/unsound/lien/withdrawal/expired | corresponding code | None (except the handler's intended refusal-disposal for fruit/flower) |

## Findings

- F-01 (Medium): six of ten advertised curing inputs are unreachable.
- F-04 (Medium): `NO_PROVENANCE`/`RESIDUE_HOLD_ACTIVE` are unregistered result codes.
- F-07 (Medium): no idempotency key; a replay can consume more source.
- F-09 (Low): `quantity` appears in the generated schema but is ignored; required args are not boundary-validated.

