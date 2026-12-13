# Gate 09 — Settled and durable

Ledger, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

## Trace tuple

- **Public tool/action and schema**: sale, treatment, drying, payroll, loan and year-close tools.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler / engine mutation**: handlers call [[src/farmbench/engine/ledger.ts#postLedgerEntry]] (or once-keyed wrappers) and update `finance.cashCents` from the ledger balance.
- **Scheduler/Night caller**: `finance` and `scoring` slots in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `LedgerState.postings` (with `onceKey` and monotone posting ids), `finance.cashCents`, `termLoans`, obligations, `InventoryLotState.valueCents`.
- **Observation/alert**: payables/deadlines ([[src/farmbench/engine/observe-alerts.ts#namedDeadlines]]).
- **Recovery action**: repayment/refinance.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]], [[src/farmbench/engine/scoring.ts#scoreFarmRun]], [[src/farmbench/engine/scoring.ts#bankruptcyReason]].
- **Exact source symbols**: `postLedgerEntry` (`ledger.ts:147`), `computeNav` (`scoring.ts:1063`), `forcedLiquidationNav` (`scoring.ts:1271`), `scoreFarmRun` (`scoring.ts:1320`).
- **Evidence class**: source-verified.

## Assessment

- `postLedgerEntry` rejects a closed ledger period, validates every entry, requires debits = credits, assigns a monotone `POST-<n>` id above the highest existing sequence, and returns unchanged when a `onceKey` already exists. Duplicate hooks therefore cannot double-post.
- Invariant hub requires ledger cash to equal `finance.cashCents` and term loans to match, so a drifted balance fails at the phase boundary ([[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]).
- `computeNav` and `forcedLiquidationNav` share the scoring fold; [[src/farmbench/engine/state/nav.ts#navFor]] tags the basis so holding and forced marks cannot be confused, and `assertSafeInteger` rejects unsafe money.
- Snapshot hashing binds persisted state to bytes ([[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]], [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]]).

No double-post or replay-drift path was found in the audited seams.

**Result: PASS.**
