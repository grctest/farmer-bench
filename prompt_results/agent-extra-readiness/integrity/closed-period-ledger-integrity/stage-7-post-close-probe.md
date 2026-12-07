# Stage 7 - Post-close probe

Post or mutate after `closePeriod`; is the mutation blocked or allowed?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `postLedgerEntry` closed guard |
| Reachable | Yes | source-verified | but flag is false after the tool |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | **No across tools** | source-verified | close tool resets the flag |
| Observable/recoverable | No | source-verified | no status surfaced |

## Stage trace

- Direct helper: `postLedgerEntry` throws `ledger period closed at tick N rejects further postings` when `ledger.closed === true` (`ledger.ts:160-164`). Unit test `tests/unit/engine/ledger.test.ts:57-66` verifies this on the pure helper.
- Live tool: after `close_period`, state.ledger.closed is false (`finance-tax.ts:424-428`), so the guard does not fire. Cash sales, expenses, loans and night settlement can all post afterwards.
- Idempotency: a second `close_period` for the same year is refused by the `period_closed:${yearIndex}` marker in `programsState.applications` (`finance-tax.ts:410-417`), not by the ledger.
- Source symbol: `src/farmbench/tools/registry/finance-tax.ts#close_period`.
- Evidence class: source-verified.

## Assessment

Allowed in practice. The unit test passes because it tests `closePeriod` + `postLedgerEntry` directly, never the tool that clears the flag. See FB12-H1.
