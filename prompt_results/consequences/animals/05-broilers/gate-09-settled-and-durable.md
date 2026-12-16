# Gate 9 - Settled and durable

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: head and book value removed (`src/farmbench/engine/livestock-value.ts#removeHeadAndValue`);
  `meat-chicken` lot provenance; processing fees, cash, receivables, disposal cost, indemnity
  through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Once-only guards**: slot ledger, treatment records, death/disposal keys, dispatcher
  idempotency, batch rollback.
- **Durability**: persists across snapshots and rollover; NAV reads the same state.

Result: **PASS**.
