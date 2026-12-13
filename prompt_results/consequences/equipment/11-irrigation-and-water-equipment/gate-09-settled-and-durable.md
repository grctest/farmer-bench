# Gate 9 - Settled and durable

Water/energy use, repairs, fines, crop sales, receivables, liabilities and NAV
post once and survive replay/year rollover.

## Once-only evidence (source-verified)

- Balanced ledger postings with monotonic ids; the Night burst bill uses
  `postOnceKeyedLedgerEntry` keyed `settlement:burst-irrigation-repair:<field>:<year>`.
- Irrigation electricity posts per completion; over-allocation records a
  violation once per order.
- Pivot service/winterisation post once per call; the tool is the single posting
  site for each.
- Storm/flood damage is event-stamped.
- Pump-dependent gate is state-derived and idempotent.
- `assertStateInvariants` runs on validated ticks and reads.

## Not verified

Replay identity was not executed. The once-key design is present; a fixed-seed
replay is recommended before ranking.

## Verdict

Source-level single-posting holds; runtime replay not re-probed.
