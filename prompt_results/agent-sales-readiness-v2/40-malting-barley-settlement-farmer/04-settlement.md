# Stage 4 — Settlement

Question: does `maltingBarleySettlementCents` pay the contract price in spec and the feed price out of
spec?

## What works

- **source-verified** `maltingBarleySettlementCents({quantity, contractPriceCents, feedPriceCents, discountCents, specsMet})` returns `round(quantity × contractPriceCents)` when `specsMet`, else `round(quantity × max(0, feedPriceCents - clampedDiscount))` (`src/farmbench/engine/specialty-contracts.ts:498-520`).
- **source-verified** It validates quantity and clamps the discount per unit through `clampSpecialtyDiscountCents(..., perUnit=true)`.
- **source-verified** Live caller 1: the elevator outlet (`logistics.ts:1834`) with spec from the lot grade.
- **source-verified** Live caller 2: the specialty outlet (`markets-specialty.ts:1520-1540`) with spec from `maltingContractClaimStatus` + harvested grade + cumulative quality + identity gates.

## What is broken

- **source-verified** The elevator caller's `specsMet` is only `grade === 'malting' && !fusariumRejected && donRisk < threshold` (`logistics.ts:1825-1830`). It does not re-check protein, moisture or germination against the harvest report, so a lot whose grade says malting but whose stored moisture rose (or whose report is stale) still gets the premium at the elevator, while the specialty outlet would pay feed.
- **source-verified** The elevator caller passes `discountCents: 0`, so the feed discount is just the 40 c constant.

Fix: share one `maltingSettlementForLot(lot)` that runs `maltingContractClaimStatus` at every outlet.
