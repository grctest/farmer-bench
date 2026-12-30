# Stage 3 — Batch processing and lot minting

Gate result: **Pass (source) with defects** — a real raw lot is consumed, 0.97 yield is
applied, and engine-named lots are minted; caller quantity/price cannot be set.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Tool exists | `process_value_added_batch` (`src/farmbench/tools/registry/value-added-processing.ts:116`), phase `M/A/E`, domain `field_work` | source-verified |
| Handler args | `lineId`/`line_id`, `lotId`/`lot_id`, `packaged` (boolean); schema admits them via `COMMON_TOOL_ARG_KEYS` (`lineId`, `lotId`, `kind`) and `VALUE_ADDED_HANDLER_ARG_KEYS` (`packaged`) | source-verified |
| Requires owned line | handler checks `state.extendedSystems.valueAdded.lines` before any disposal side effect; engine re-checks | source-verified |
| Draws a real raw lot | `processValueAddedBatch` (`value-added-processing.ts:945`) finds `state.inventory` lot, refuses `quantity <= 0` | source-verified |
| Yield 0.97 | `outputKg = Math.floor(consumedKg * profile.yieldRatio * 1_000) / 1_000`; `yieldRatio` = 0.97 for freezing | source-verified |
| Batch/lot ids | `VAL-BATCH-<sequence>` via `nextSequenceAfter('VAL-BATCH', allBatches, batchSequence)`; output `VAL-LOT-<lineId>-<year>-<day>-<sequence>` | source-verified |
| Kg quantities | output lot `unit: 'kg'`, `quantity: outputKg`; `rawLotQuantityKg` converts `kg`/`lb`/`cwt`/bunch | source-verified |
| Caller price ignored | handler ignores `priceCents`, `priceCentsPerKg`, `valueCents`, `grade` and echoes them in `ignoredArgs` | source-verified |
| Caller quantity ignored | quantity is derived from source lot + remaining daily capacity; however `quantity` is admitted by the shared schema and **not echoed** (FRZ-09) | source-verified |
| Capacity | `processedTodayKgByLine` counter keyed by `<year>-<day>`; `remainingKg = max(0, 300 - used)`; partial batches leave the raw remainder | source-verified |
| Batch cap | `MAX_PROCESSING_BATCHES = 24` active batches (via `activeProcessingBatches`) → `RECORD_CAP_EXCEEDED` | source-verified |
| Input alias gate | `rawInputProductId(productId)` mapped to `produce`; aliases include potato, pumpkin, sugar_beet | source-verified |
| Costs | labour `consumedKg × 6 × 25` = 150¢/kg; energy `consumedKg × 480` = 480¢/kg; optional packaging 3¢/kg (+7 days shelf life) | source-verified |
| Provenance | `source.valueCents` required (>0) else `NO_PROVENANCE`; consumes proportional value; applies `gradeMultiplier(source.grade)` | source-verified |
| Ledger | debit `inventory` totalCost / credit `cash` totalCost (`VALUE-ADDED-COST:<batchId>` once key); raw→finished transfer is implicit in inventory | source-verified |
| Chain audit | `recordChainAudit(..., VALUE_ADDED_CHAIN, VALUE_ADDED_PRODUCTION_DUTY_ID)` | source-verified |
| Idempotency | no tool-level key — **FRZ-03** | source-verified |

## Trace

- **Public tool/action**: `process_value_added_batch { lineId, lotId, packaged? }`.
- **Registration**: order 145.2, `valueAddedToolEntries`, single entry.
- **Availability predicate**: phase `M/A/E`; no domain gate.
- **Handler**: `value-added-processing.ts` tool entry → `disposeRefusedLotForProcessing`
  (only for refused perennial/flower culls) → `processValueAddedBatch`; success adds
  `redirect: ['sell_direct']` for `freezing`/`canning`.
- **Engine mutation**: consumes the raw lot (`consumeInventoryQuantity`), appends the finished
  lot to `state.inventory`, appends the batch to `extendedSystems.valueAdded.batches`,
  updates `processedDayKey`/`processedTodayKgByLine`, posts the ledger, records chain audit.
- **Scheduler/Night caller**: none (synchronous).
- **Persisted state/invariants**: `assertValueAddedState` checks batch cap, batch ids,
  `lineId`/`kind`, produced day 1..365, shelf-life positive, non-negative `processedKg`,
  `batchSequence >= highest live sequence`, and per-line `processedTodayKgByLine` values finite
  and within the line's capacity.
- **Observation/alert**: `get_value_added_status` returns the new batch and lot with age,
  remaining shelf life, spoilage share and expected revenue.
- **Ledger/NAV**: cash falls by the transformation cost; inventory book value gains
  `consumed value + cost`; total NAV is neutral except a downgraded raw grade
  (`gradeMultiplier < 1` writes the haircut into the finished lot value).

## Numeric example (source-derived)

From a 400 kg `potato` lot at 100,000¢ (250¢/kg), one call consumes the capacity cap
(300 kg, since remaining = 300):

- output = `floor(300 × 0.97 × 1000)/1000 = 291 kg`
- labour = `300 × 6 × 25 = 45,000¢`; energy = `300 × 480 = 144,000¢`; total cost 189,000¢
- consumed value = 75,000¢; finished book value = 264,000¢
- remaining raw = 100 kg, 25,000¢; `remainingCapacityKg = 0`
- batch `VAL-BATCH-<n>`, lot `VAL-LOT-<lineId>-<year>-<day>-<n>`

## Defects

- **FRZ-03** — no idempotency key: the dispatcher only dedupes an identical call within the
  same round (`native:<roundsUsed>:<hash>`) or by explicit `callId`; a retry in a later round
  consumes the remaining raw lot and mints a second batch.
- **FRZ-09** — a caller `quantity`/`quantityKg` is admitted by the shared schema but neither
  honoured nor echoed in `ignoredArgs`.
