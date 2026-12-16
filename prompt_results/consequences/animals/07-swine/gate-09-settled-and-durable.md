# Gate 9 - Settled and durable

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: head/book value via `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`;
  pork/piglet lots and cull sales; feed/vet/manure/disposal costs, fines and indemnity through
  `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Once-only guards**: treatment ids, dose keys, disposal keys, slot ledger, dispatcher
  idempotency, batch rollback.
- **Durability**: state and ledger persist across snapshots and rollover; NAV reads the same state.

Result: **PASS**.
