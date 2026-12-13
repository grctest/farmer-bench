# Gate 9 - Settled and durable

Repairs, maintenance, energy/liability entries, receivables and NAV post once
and survive replay/year rollover.

## Once-only evidence (source-verified)

- Balanced postings with monotonic ids; fire/spill/repair once keys.
- Construct condition gain idempotent by work-order id.
- Storm/flood event stamps.
- Automation annual maintenance once per asset per year; Night wear once per asset per Night.
- Energy and biogas settlements once-keyed; export once per meter credit sequence.
- Sensor drift stamped once per day.
- `assertStateInvariants` runs on validated ticks and reads.

## Not verified

Replay identity and 730-day cycles were not executed; fixed-seed replay is recommended.

## Verdict

Source-level single-posting holds; runtime not re-probed.
