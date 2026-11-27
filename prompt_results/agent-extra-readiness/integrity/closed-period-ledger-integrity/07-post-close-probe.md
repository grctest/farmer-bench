# Stage 7 — Post-close probe

**Design claim.** Posting or mutating after `closePeriod` must be blocked; the prompt suspects no closed-period guard exists.

**Source-verified behavior.** `src/farmbench/engine/ledger.ts#postLedgerEntry:147-151`:
```
if (ledger.closed === true) {
  throw new TypeError(`ledger period closed at tick ${String(ledger.closedAtTick ?? 0)} rejects further postings`);
}
```
This is the first statement in the function, before validation, totals, account mapping and journal append. `closePeriod` sets the flag (`:375,392-393`). The `close_period` tool also refuses a second close via `state.ledger.closed === true || applications.includes(marker)` (`tools/registry/finance-tax.ts:319-325`), returning `ALREADY_CLOSED` with `ignoredArgs`.

**What works.** Both the low-level posting path and the tool-level close path reject post-close mutation with a real throw / structured code, not a log. The suspected seam is **not** source-verified — the guard exists and is live.

**What is broken/missing.**
1. The global `closed` flag has no period key, so a "closed" ledger blocks *all* future postings, including ordinary Night settlement (Stage 5). This is over-enforcement, not under-enforcement.
2. No persisted/live status surfaces `closed` to the agent through `get_credit_status`/`get_lender_status`/observation (Stages 1, 4), so a post-close rejection appears without prior warning.
3. `tests/property/engine/ledger.test.ts:100-140` verifies period close arithmetic but there is no test asserting `postLedgerEntry` throws *after* close; `tests/unit/engine/ledger.test.ts` does not cover close at all. This is a test-coverage gap, though the source guard is clear.

**Fix.** Add a unit test `expect(() => postLedgerEntry(closed, clock, 'late', entries)).toThrow(/period closed/)`, and implement the period-keyed guard from Stage 5.

**Evidence class:** source-verified. No runtime probe run.
