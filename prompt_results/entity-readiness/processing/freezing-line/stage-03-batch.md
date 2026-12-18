# Stage 3 — Batch processing and lot minting (`process_value_added_batch`)

**Verdict: Partial.** Core mutation is source-verified; idempotency and source-quality lineage are open.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed | Pass | One entry `process_value_added_batch`, order 145.2, `field_work`, `M/A/E` (`tools/registry/value-added-processing.ts:108-176`). |
| Reachable | Pass | Handler reads `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`; no `available`/`prerequisite` gate. A harvested produce lot (e.g. `potato`) or a graded `-GRADED` lot is accepted via `rawInputProductId`/`inputAliases`. |
| Executed | Pass | `processValueAddedBatch(state, lineId, lotId, clock, packaged)`; failure returns original state with a specific code. |
| Draws a real raw lot | Pass | `state.inventory.find(lot.id === lotId)`, quantity>0, product-alias gate, withdrawal probe (`value-added-processing.ts:898-949`), then `consumeInventoryQuantity` (`:1050-1054`). |
| Applies 0.97 yield | Pass | `outputKg = floor(consumedKg * profile.yieldRatio * 1000)/1000` (`:1011`); integer-gram rounding. |
| Mints `VAL-LOT-…`/`VAL-BATCH-…` kg lot | Pass | `outputLotId = VAL-LOT-${lineId}-${year}-${day}-${sequence}`, `batch.id = VAL-BATCH-${sequence}`, lot `unit:'kg'`, `productId: 'processed_freezing'` (`:1055-1062`, `:1111-1130`). |
| Caller cannot set quantity or price | Pass | No quantity/price argument in the handler signature; `ignoredArgs` echoes `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` (`tools/registry/value-added-processing.ts:159-164`). Value = source book value + costs (`:1039-1048`). |
| Idempotency | **Fail (F-03 / CL-05)** | No batch key or replay guard in `processValueAddedBatch(state, lineId, lotId, clock, packaged)` (`:887-893`); repeating the same call consumes more of the lot and mints a fresh sequence. |
| Repeatable day cap | Pass | `processedDayKey`/`processedTodayKgByLine` cap 300 kg/day per line (`:955-970`, `:1143-1152`). |
| Ledger posts once | Pass | Single `postLedgerEntry` debit inventory / credit cash for `totalCostCents` (`:1086-1105`); `postOnceKeyedLedgerEntry` guards disposal. |

## Complete trace

- **Public tool/action and exact schema**: `process_value_added_batch`; args `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`; ignored `grade`/`priceCents`/`priceCentsPerKg`/`valueCents`.
- **Registration/availability**: `valueAddedToolEntries`, `field_work`, `M/A/E`, one entry, no placeholder.
- **Handler**: `tools/registry/value-added-processing.ts:117-175` (includes `disposeRefusedLotForProcessing` pre-gate and `redirect: ['sell_direct']` for `freezing`/`canning`).
- **Engine mutation**: `value-added-processing.ts#processValueAddedBatch` (`:887-1190`) — consume raw units, append finished lot and batch, post transformation cost, stamp processed-day counter, `recordChainAudit`.
- **Scheduler/Night caller**: none at creation; the batch later ages in `advanceProcessingNight` via `labor-system.ts#runNightDomainPasses:533`.
- **Persisted state/invariants**: `inventory[]` (+`processedFromLotId`), `valueAdded.batches[]`, `batchSequence`, `processedDayKey`/`processedTodayKgByLine`, `ledger`, `finance.cashCents`; `assertValueAddedState` validates ids/caps/sequence (`invariants-extra.ts:958-1008`).
- **Observation/alert**: `get_value_added_status` reports batch age/shelf-life/spoilage and engine sale price; `observe-alerts.ts#valueAddedAlerts` emits pending-expiry alerts.
- **Ledger/NAV settlement**: cost capitalised into lot value; inventory NAV rises by source value + cost while cash falls by cost; no register-price margin is minted at booking.
- **Evidence class**: source-verified (absence of idempotency is a source-level finding; runtime replay not re-probed).

Open findings: **F-03 (Medium, no idempotency)**; **F-01 (High, grade/quality lineage — detailed in Stage 6)**; **F-05 (Low, ambiguous `UNKNOWN_ID`)**.
