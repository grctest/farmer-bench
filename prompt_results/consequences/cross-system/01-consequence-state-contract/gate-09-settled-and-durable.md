# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Double-entry settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry` refuses unbalanced entries and appends monotonic `POST-` ids; `#assertLedgerBalanced` guards state checks; `#accountBalanceCents` derives cash from the journal.
- Once-only keys: `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`, `#postCappedLiabilityOnce`, `#payOrAccrue` (cash-covered remainder accrues to `accounts_payable`).
- NAV: `src/farmbench/engine/scoring.ts#computeNav` reads posted balances; `#scoreFarmRun` returns both bases; `#bankruptcyReason` is the single terminal gate.
- Snapshot/replay: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`; `src/farmbench/engine/facade.ts#stateHash`.
- **Gap F-01-03 (Medium, repeat)**: the capped waste liability is settled once per year at the cap with the remainder unposted, so the liability carried in `fines`/cash is lower than the computed pollution liability for a large spill. The posting is durable and once-only, but incomplete.
- Fine posting on evasion correctly splits cash and `accounts_payable` (`src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`).

No double-post was found in the sampled once-keyed paths.
