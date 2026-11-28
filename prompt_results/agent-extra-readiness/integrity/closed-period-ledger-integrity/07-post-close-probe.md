# Stage 7 — Post-close probe

Is a post-close mutation blocked or allowed?

**What works (`source-verified`).** The guard at `src/farmbench/engine/ledger.ts:147-151` throws `ledger period closed at tick … rejects further postings` for any post-close `postLedgerEntry`. The freeze is real, not logged-only.

**What is broken/missing (`source-verified`).** (a) No test asserts the rejection: `tests/unit/engine/ledger.test.ts` never calls `closePeriod`; `tests/property/engine/ledger.test.ts:128` calls it only for close arithmetic (`:130-135`) and never posts afterward. See F3. (b) The global flag means a mid-year close traps the rest of the season (F1). (c) The agent sees no closed status (F2).

**Fix.** Add `expect(() => postLedgerEntry(closed, clock, 'late', entries)).toThrow(/period closed/)` to both suites; combine with the `closedThroughTick` change from F1.
