# Stage 7 — Shortfall

Question: is `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` applied as a real buyback on undelivered
quantity?

## What works

- **source-verified** After delivery, `shortfallQuantity = contract.quantity - deliveredQuantity`, and a buyback price is `spotPrice + max(0, round(15 * (2 - standing.termsMultiplier)))` (`marketing-contracts.ts:1310-1323`), i.e. the 15 c/unit penalty adjusted by buyer terms.
- **source-verified** The penalty is posted as a payable obligation (`BUYBACK-<contractId>`) and a crop-sale lien, not just a notice (`:1325-1360`), and the contract's shortfall fields are persisted.
- **source-verified** The seller shortfall also reduces counterparty standing and records a reputation hit (`:1370-1410`) — see the buyer-reputation audit for why that is semantically inverted.
- **source-verified** The roll/cancel helpers price a buyback from spot plus the same adder (`:1620-1635`).

## What is broken

- **source-verified** The shortfall penalty is charged at the buyback price (`spot + adder`) rather than the 15 c/unit alone; the multiplier `2 - termsMultiplier` makes it larger for worse terms, and the spot leg means the penalty scales with the market. The name `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` suggests a flat 15 c.
- **source-verified** No buyer-default marker is set, so an undelivered contract does not trip the buyer-default cascade (prompt 35).

Fix: name the shortfall charge `buybackPriceCents` and disclose the spot leg; write the buyer-default marker only for true buyer nonpayment.
