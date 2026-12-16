# Stage 5 — Period close

Question: trace `closePeriod`; does it seal the period against later mutations?

## What works

- `src/farmbench/engine/ledger.ts#closePeriod` asserts balance, zeroes income/expense into `retained_earnings` with one balanced posting (or none when there is nothing to close), then sets `closed: true` and `closedAtTick = clock.ticks` (source-verified, lines 609–657).
- `postLedgerEntry` rejects any posting while closed and `clock.ticks <= closedAtTick`, so the close is authoritative for the ticks it covers; a later tick opens the next period.
- The `close_period` tool refuses a second close in the same year via the `period_closed:<year>` application marker *or* the watermark, emits one `PERIOD_CLOSED` notice and returns the trial balance and balance sheet (`finance-tax.ts` lines 383–440).

## What is broken or missing

- The seal is a watermark, not a lock: postings at later ticks in the same crop year are accepted (by design, per the tool description "keeping the ledger postable thereafter"), but the year marker then prevents a second close, so that year's new income/expense is not closed until the next year's close. Marker, watermark and trial balance therefore tell three different stories (F1).

## Evidence

- Source-verified: `ledger.ts` lines 150–168, 609–657; `finance-tax.ts` lines 383–475.
