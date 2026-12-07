# 58 - The forage-seed-byproduct farmer

Lens: hay priced by tested RFV, while seed has no revenue path and byproducts have no dedicated
sale outlet.

## Verdict

**Partially functional.**

- Technical support: **partial**. Hay cut/bale/store/test/sell is wired and RFV really changes
  value and payable price. Seed is a buy-only input with an explicit `NOT_SELLABLE` gate, and there
  is no byproduct sale branch. Re-testing a lot is a no-op spend.
- Economic result: **hay value flow is real; seed/byproduct value flow does not exist.** No
  phantom revenue was found, but the "sell seed and byproducts" half of the persona has no outlet.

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
