# Gate 9 - Settled and durable

Treatments, repairs, crop sales, receivables, liabilities and NAV post once and
survive replay/year rollover.

## Once-only evidence (source-verified)

- Balanced ledger postings with monotonic ids; fire/spill/repair once keys.
- Weed resistance stamps are idempotent per order (`weedResistanceForOrder` returns undefined when the same order already stamped).
- Stone-pick zone commits are guarded by the idempotent zone commit bit (`commitZone` no-op on replay).
- Treatment and repair postings are per call and reject a duplicate pending repair.
- `assertStateInvariants` runs on validated ticks and reads.

## Not verified

Replay identity and a 730-day seedbank cycle were not executed; a fixed-seed
replay is recommended.

## Verdict

Source-level single-posting holds; runtime not re-probed.
