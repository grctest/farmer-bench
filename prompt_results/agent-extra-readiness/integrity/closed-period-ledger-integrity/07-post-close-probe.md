# Stage 7 — Post-close probe

Question: post or mutate after `closePeriod`; is the mutation blocked or allowed?

## What works

- At the same or an earlier tick, blocked: `postLedgerEntry` throws `ledger period closed at tick N rejects further postings` while `closed === true` and `clock.ticks <= closedAtTick` (source-verified, lines 157–168). A legacy closed ledger without `closedAtTick` stays permanently sealed.
- The hub re-checks the ledger at every commit, so a state with a post-close posting at or before the watermark would fail.

## What is broken or missing

- At a later tick, allowed - and that is the documented watermark model. A posting after the close changes income/expense for the same crop year while `period_closed:<year>` remains set (F1).

## Evidence

- Source-verified: `ledger.ts` lines 150–168; `finance-tax.ts` lines 390–402.
