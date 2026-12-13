# Stage 7 - Profit

Can raw cost, capital, labour/energy, spoilage, channel friction, receivables,
inventory and NAV be reconciled over a fixed-seed 365-day year, and can a second
batch/sale cycle run?

**Stage verdict: partially functional.** The plumbing reconciles; payback is
**not established**.

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Outlets for finished goods | `sell_direct`, `sell_product`, specialty settlement, community transfer - all enforce `finishedGoodSaleGate` | source-verified | pass |
| Raw cost | source lot book value flows into the finished lot; no register margin at booking (`processValueAddedBatch`) | source-verified | pass |
| Capital | line capital posts to `equipment` and a NAV structure (`buildProcessingLine`, `buildPostharvestLine`) | source-verified | pass |
| Labour/energy | per batch, posted `inventory` debit / `cash` credit; postharvest `labor`+`utilities` / `cash` | source-verified | pass |
| Spoilage | one cash-neutral `losses`/`inventory` haircut per batch; disposal posts the remainder + fee (`advanceProcessingNight`, `disposeExpiredFinishedGood`) | source-verified | pass |
| Channel friction | direct capacity, standing, certification, packing labour; specialty cleanout/refuge/IP; caller price marks rejected | source-verified | pass |
| Receivables | forward/specialty collections settle through `settleDueCollections` at Night (`marketing-contracts.ts:1021`) | source-verified | pass |
| Inventory/NAV | finished lots counted at `valueCents`; lines as structures; `scoreFarmRun` sums both | source-verified | pass |
| Repeat cycle | a second batch on the same line/day within capacity, and a second sale lot, reuse the same ids/counters without collision (`VAL-BATCH` sequence, `VAL-LOT-<line>-<year>-<day>-<seq>`) | source-verified | pass |
| Traceability/withdrawal gates | batch source and inherited withdrawal; sale gate re-checks | source-verified | pass |
| Invariants | `assertValueAddedState`, `assertExpansionState` | source-verified | pass |
| Economical - payback | no fixed-seed run or margin view; line capital ($12k-$90k) plus per-batch costs against register sale prices is not reconciled | not established | not verified |
| Economical - capital integrity | line structure can be sold while capacity persists (VA-04), which can make a run look profitable by recovering capital without losing the line | source-verified | **fail - VA-04** |

## Trace

- Public tools: processing, postharvest, sale, contract and disposal tools above.
- Engine: `processValueAddedBatch`, `processHarvestLot`, `advanceProcessingNight`,
  `finishedGoodSaleGate`, `disposeExpiredFinishedGood`, `settleDueCollections`,
  `scoreFarmRun`.
- Scheduler/Night: processing spoilage and collections in the Night pass.
- Persisted state: inventory, batches, lines, contracts, ledger.
- Ledger/NAV: inventory, cash/receivables, equipment/structures, losses, other income.

## Economic result

- **Technical support:** the processing-to-sale loop works in source with real costs,
  provenance, capacity, spoilage and outlet gates.
- **Economic viability:** **not established.** No fixed-seed 365-day value-added run
  exists, and no margin view nets raw cost, capital, labour/energy, spoilage and
  channel friction against register prices. Register prices are engine-owned but the
  payback of a $12k-$90k line is not demonstrated. One seed or a reference run would
  not establish it.
