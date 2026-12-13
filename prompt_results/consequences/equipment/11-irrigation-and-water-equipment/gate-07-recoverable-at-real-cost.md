# Gate 7 - Recoverable at real cost

Irrigation, winterization, pivot/well/pump repair, burst repair and drainage
are reachable, bounded and charged once without erasing history.

## Verified (source-verified)

- Irrigation run, pivot service (6,000c), winterisation (6,000c before day 280),
  burst repair (65,000c, once-keyed at Night), well/pump/asset repair
  (`repair_infrastructure_asset`), structure repair (`repair_structure`),
  trough heating (3,500c), frost arm (18,000c), pivot fire cleanup.
- `postOnceKeyedLedgerEntry` keys the Night burst bill by field-year; the tool
  skips the ledger when `burstCostPosted`.
- Lay-up/winterisation is year-scoped, so a new season requires a new close-out.

## Gaps

- The Night burst bill has no affordability guard (F3) and the interactive tool
  recomputes rather than reading the posted cost (F4).

## Verdict

Recovery is priced and once-only; affordability authority is inconsistent.
