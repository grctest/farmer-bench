# Stage 6 - Unbalanced probe

Inject an unbalanced posting; is it rejected or silently accepted?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `postLedgerEntry` |
| Reachable | Yes | source-verified | all postings |
| Executed | Yes in tests | committed-artifact | `tests/unit/engine/ledger.test.ts:68` |
| Effective | Yes | source-verified | throws |
| Observable/recoverable | Yes | source-verified | `TypeError` |

## Stage trace

- Tool/schema: engine primitive.
- Handler: if debit total != credit total, throws `ledger posting is not balanced: debits X != credits Y` (`ledger.ts:177-181`).
- Also rejects: fewer than two entries, unknown account, repeated account, non-positive or non-safe-integer amount (`ledger.ts:552-570`).
- Property test: `tests/property/engine/ledger.test.ts` exercises the invariant over random entries.
- Source symbol: `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Evidence class: source-verified + committed-artifact.

## Assessment

Fully functional: an unbalanced posting is rejected before any state is returned.
