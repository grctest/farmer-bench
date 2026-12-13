# Gate 9 - Settled and durable

Fuel, repair, labor, violations, cash, receivables, liabilities and NAV post
once and survive replay/year rollover.

## Once-only evidence (source-verified)

- Ledger postings are balanced and monotonic (`postLedgerEntry`), once-keyed for
  fire cleanup, spills and repair (`hasLedgerOnceKey`, `repairLedgerOnceKey`).
- Construct condition gain is idempotent by `lastConstructWorkOrderId`
  (`infrastructure-assets.ts:1080-1090`, `:1578-1582`).
- Storm/flood damage is event-stamped (`cause: eventId`, `lastStormDamageDay`),
  so one event cannot charge twice.
- Work-order fuel and wear settle in the scheduler Night pass once per worked machine.
- Violations post through `recordViolation` with a notice and penalty.

## Not verified

Replay and 730-day durability were not executed. Source once-key design is
present; a fixed-seed replay is recommended before ranking.

## Verdict

Source-level single-posting holds. Runtime: not re-probed.
