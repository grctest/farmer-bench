# Score neutrality of donated standing

Covers `lat.md/scoring.md#NAV and outcomes` (committed-artifact) against source
(source-verified).

## How the neutralizer works

`commitDonation` grants standing points and records them per neighbour in
`FoodBankIntakeState.donationStandingPoints`. `environmentalQualityBreakdown`
(`src/farmbench/engine/scoring.ts`) prices neighbour standing into NAV only for the part
above neutral 50 that was **not** earned by donations (it reads the donation points at
`scoring.ts:641` and subtracts them). The `donate` tool description states the same: "Standing
is persisted and its donated portion is neutralized in NAV, so a gift books no NAV credit."

## Cash side

A product gift moves inventory to the food bank with no cash. A cash gift posts to the
`charity` account in the chart of accounts, which is an expense, so it lowers NAV rather than
raising it. There is no double credit for one physical lot: the receipt and the standing delta
are written in one state transition, and the lot is consumed once.

## Observed outcome

Cash, receivables and NAV do not move twice for one gift, and the donated standing adds no
NAV. See finding D-1 for the separate terms effect.
