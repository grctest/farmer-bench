# Gate 9 - Settled and durable

Feed/milk removal, repair, dump, receivables, liabilities and NAV post once and
survive snapshots, replay and year rollover.

## Once-only evidence (source-verified)

- Balanced ledger postings with monotonic ids; once keys for fire/spill/repair.
- TMR lot id derives from year/day/posting count; component inventory is removed
  with proportional value once per mix.
- Full tank dump posts once at Night with a per-herd/day notice id.
- Parlour calibration notice id is per year/day.
- Milk sale consumes the lot once through `consumeInventoryQuantity`.
- Withdrawal and treatment records gate sale once until expiry.

## Not verified

Replay and year-boundary identity were not executed. Source once-key design
present; a fixed-seed replay of mix -> feed -> collect -> dump is recommended
before ranking.

## Verdict

Source-level single-posting holds. Runtime: not re-probed.
