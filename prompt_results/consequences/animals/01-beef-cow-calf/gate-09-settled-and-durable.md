# Gate 9 - Settled and durable

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Settlement**: `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` removes integer
  head and book value; `#livestockSaleBookValueEntries` offsets proceeds by removed book value;
  `#livestockWriteOffEntries` posts mortality/depopulation write-offs;
  `src/farmbench/engine/ledger.ts#postLedgerEntry` books cash, receivables, veterinary and fines.
- **Once-only guards**: death movements and disposal keys (`disposalCompoundedMovementIds`),
  treatment ids, sale completion hooks, processor slot ledger keys.
- **Durability**: `HerdState`, inventory lots and the ledger persist across snapshots and year
  rollover; `computeNav` reads the same persisted state.
- **Replay**: dispatcher idempotency keys (content hash of tool/args/phase/round) and
  `invokeBatch` rollback prevent duplicate postings within a round.
- **Contamination path**: a refused load pays zero at a posted disposal cost
  (`MILK_OUTLET_DISPOSAL_COST_CENTS` analogue for milk; livestock refusals leave head unchanged).

Result: **PASS** - one posting per settled event with persisted provenance.
