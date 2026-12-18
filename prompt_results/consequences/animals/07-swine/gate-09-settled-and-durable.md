# Gate 9 - Settled and durable

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: `manage_livestock feed/water/treat/...`, `process_livestock`,
  `send_to_processing`, `sell_product`, `cull_livestock`, `apply_manure`, `manage_manure`.
- **Schema**: see gate 1.
- **Availability**: livestock/markets domains.
- **Handler**: the handlers in gate 8 plus `registry/manure.ts#applyManure`.
- **Engine mutation**: `postLedgerEntry` postings for feed, care, handling, fines, proceeds;
  `removeHeadAndValue` for head/value; `scheduled` processing receivable.
- **Scheduler/Night caller**: markets Night (`settleDueProcessing`), finance Night (manure,
  disposal), livestock Night (handling wage).
- **Persisted state**: ledger postings, `finance.cashCents` (kept equal to the ledger cash
  balance by each writer), inventory lots, scheduled rows, slot ledger.
- **Observation**: ledger-derived cash and NAV readouts.
- **Recovery action**: overpayments are not reversible by caller; the same actions can be
  repeated only within their guards.
- **Buyer/disposal gate**: sale gate.
- **Ledger/NAV settlement**: `ledger.ts#postLedgerEntry` (balanced entries),
  `scoring.ts#computeNav`/`#forcedLiquidationNav` (herd at book value, lots at value).
- **Durability**: canonical state is hashed and snapshotted (`persistence/snapshot-storage.ts`),
  and `assertStateInvariants` re-checks ledger/cash equality on every validated tick.

## Repeated-completion and replay checks (source-derived)

- `process_livestock`: each accepted call removes exactly `headCount` and mints one lot; a replay
  with the same content hash is stopped by the dispatcher idempotency key, and a new call needs
  remaining head.
- `send_to_processing`: removes head and books one `PROC-` receivable; the pickup settlement
  filters the due item and removes it in the same state update, so a second pass finds nothing.
- `sell_product`: removes quantity from lots and posts proceeds once; repeated calls need
  remaining quantity.
- `recordCareTask`: same-tick and same-day guards bound health credit; see gate 7 for the
  cross-phase cash caveat.
- `microclimate`: charges only when the persisted value changes.
- `manure storage overflow`: one fine per facility while over freeboard (`manureOverflowMarks`).
- `disposal compounding`: per-night settlement keys in `disposalCompoundedMovementIds`.

## Gate verdict

**PASS with caveats.** Settlement is balanced, ledger-derived and durable across snapshots and
the year boundary. No double-posting path was found for processing, product sales, care health
credit, microclimate or manure overflow marks.

Caveats (source-verified):
- The swine manure handling wage (`livestock-tick.ts#advanceHerdForTick`,
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY`) is posted only when pre-tick cash covers it; when cash is
  short the cost disappears instead of becoming payable (SW-09). It also reads
  `tick.state.finance.cashCents` (the pre-tick state) rather than the running ledger.
- `processorSlotLedger` and `processorDeliveryUsage` accumulate one key per processor per day for
  the whole run with no pruning.
- `waterAction=treat` posts a cost with no state effect, so the ledger records an expense for
  nothing (SW-04).
- A processing receivable is booked at delivery but cash arrives on the pickup day; a forced
  liquidation before pickup discounts it through `deferredSaleClawbackCents` in scoring, so the
  timing is priced rather than silently assumed.
