# Gate 9 - Settled and durable

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: chore/vet/disposal/replacement cash and bite liability through
  `src/farmbench/engine/ledger.ts#postLedgerEntry`; dog head/value removed on death through
  `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- **Once-only guards**: chore per phase; liability posting per incident; disposal keys;
  dispatcher idempotency.
- **Durability**: herd and predation state persist across snapshots and rollover; NAV reads the
  same state (`computeNav`).

Result: **PASS**.
