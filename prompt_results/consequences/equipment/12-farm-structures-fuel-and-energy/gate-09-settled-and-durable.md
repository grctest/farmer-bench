# Gate 9 - Settled and durable

Repairs, cleanup, energy, product sales, receivables, liabilities, insurance and
NAV post once and survive replay/year rollover.

## Once-only evidence (source-verified)

- Balanced ledger postings with monotonic ids; fire/spill/leak/repair once keys
  (`hasLedgerOnceKey`, `postOnceKeyedLedgerEntry`, `postFuelTankLeakCostOnce`).
- Storm damage is stamped by event id (`lastStormDamageEventId`), so one event
  cannot charge twice.
- Storage explosion/combustion settle once per stamped event.
- Generator fuel is drawn per outage night with a bounded notice.
- Structure repair posts once per call and clears the linked asset failure without a
  second charge.
- `assertStateInvariants` runs on validated ticks and snapshot reads.

## Not verified

Replay identity and a 730-day structure/asset cycle were not executed. Source
once-key design is present; fixed-seed replay is recommended.

## Verdict

Source-level single-posting holds; runtime not re-probed.
