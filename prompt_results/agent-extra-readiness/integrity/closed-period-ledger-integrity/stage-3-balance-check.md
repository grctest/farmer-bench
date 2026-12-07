# Stage 3 - Balance check

Trace `assertLedgerBalanced`; is it invoked on every posting path, not just in tests?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `ledger.ts:377` |
| Reachable | Yes | source-verified | `public/engine-finance.ts:133` |
| Executed | Yes | source-verified | inside `postLedgerEntry` |
| Effective | Yes | source-verified | global totals + each posting |
| Observable/recoverable | Yes | source-verified | `TypeError` |

## Live caller chain

| Caller | Context |
| --- | --- |
| `engine/ledger.ts:255` | every `postLedgerEntry` |
| `engine/state/invariants.ts:1130` | `assertLedger` in the invariant hub |
| `runner/scripted.ts:1339` | scripted runner final check |
| tests | e.g. `tests/unit/engine/ledger.test.ts`, `markets-finance.test.ts`, `crop-operations.test.ts` |

## Assessment

Fully functional and live: every posting validates the resulting ledger, and the invariant hub re-validates on state validation. This is not test-only.
