# 58 - The forage-seed-byproduct farmer

Lens: hay priced by tested RFV, while seed has no revenue path and byproducts have no dedicated
sale outlet.

## Verdict

**Partially functional -> Partially functional (unchanged after re-verification).**

- Technical support: **partial**. Hay cut/bale/store/test/sell is wired and RFV really changes
  value and payable price. Seed is a buy-only input with an explicit `NOT_SELLABLE` gate, and there
  is no byproduct sale branch. Re-testing a lot is a no-op spend.
- Economic result: **hay value flow is real; seed/byproduct value flow does not exist.** No
  phantom revenue was found, but the "sell seed and byproducts" half of the persona has no outlet.

### Enhancement pass

Counts: **3 confirmed / 2 corrected / 0 invalidated / 1 new** (5 original findings re-derived from
current source; no runtime probe). F58-01 was corrected and downgraded: resolved tests are dropped
each Night (`forage.ts:868`), so the persistent stale-test claim is wrong; same-night duplicate
tests waste a fee instead. F58-03's guarded-outlet list was widened (Night fills now enforce the
gate). NEW-01 records that RFV revaluation compounds on the already-revalued value. See
[[findings-and-fixes.md]] and [[verification.md]].

## Evidence basis

Seed 42, current ruleset, "standard diversified farm", 365 days. No probe was authorized, so runtime
behaviour is **not re-probed**. See [[verification.md]].

## Files

- [[stage-01-orientation.md]]
- [[stage-02-storage.md]]
- [[stage-03-rfv-test.md]]
- [[stage-04-forage-sale.md]]
- [[stage-05-seed-path.md]]
- [[stage-06-byproduct-path.md]]
- [[stage-07-settlement-ticket.md]]
- [[stage-08-settlement-evidence.md]]
- [[findings-and-fixes.md]]
- [[verification.md]]
