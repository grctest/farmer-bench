# Stage 5 - Settlement

## What works (source-verified)

- Settlement happens in `createApiarySystem` on the contract's end day: delivered colonies are those contracted that are alive and at the target field, `fulfilledColonies` is counted, and the settlement kind is `delivery` when any colony was fulfilled else `booking`.
- A delivered contract pays `feeCentsPerHive * fulfilledColonies * feeFactor` where the fee factor is `min(1, fulfilled/requiredHives)` times bloom/forage/coordination modifiers (lines 1738-1770); the booking path pays 25%.
- Cash legs are once-keyed (`pollinationSettlementOnceKey`) and the deposit refund is once-keyed too; the invariant re-derives `settlementCents` from kind and fee factor.
- A bloom-spray breach is derived from persisted work orders and can dock the fee.

## Gaps for an agent

- The fee factor's bloom/forage/coordination modifiers are not itemised in the result (it reports a summary string), so the agent cannot see why a delivered contract paid less than the full fee (Low).
- Partial fulfillment pays pro rata but the coverage shortfall is only recorded on the contract (Low).

## Verdict

**Exposed, reachable and settled**: payout really depends on delivery and bloom overlap.
