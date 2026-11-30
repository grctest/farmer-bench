# Stage 4 — Donation

Product and cash donations retire one lot once, post exactly one standing/reputation gain with a replay-stable transfer id, and neutralize the donated value in NAV. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `donate` (registry/community.ts:1194-1370) with documented schema |
| Reachable | Pass | food bank / town neighbours, saleable lots, cash, intake phases |
| Executed | Pass | `resolveDonationLot` (community.ts:262) + `commitDonation` (registry:218) retire one lot once |
| Effective | Pass | `mirrorNeighbourStanding` writes neighbour standing + reputation; intake points capped at 100 |
| Observable | Pass | `communityReport` publishes donations, intake cap/remaining/reset |
| Settled/durable | Pass | receipt persisted in `foodBank.donations`; NAV donated portion neutralized |
| Repeatable | Pass | `deriveDonationTransferId` + `DUPLICATE_DONATION` guard; daily cap reset at Night |

## Complete trace

- **Public tool / schema:** `donate` (order ~90, phase `M/A/E`) args neighbour, product/lotId or cash amount, `actingAs`/`operator`; returns donor, lot, standing gain, transfer id.
- **Registration / predicate:** `communityToolEntries` → `TOOL_REGISTRY`; `donationPreconditions` (registry:167-209) checks counterparty kind, supervisor authority, intake phase, and duplicate transfer id before any move.
- **Handler:** `registry/community.ts:1228` calls `resolveDonationLot(state, productId, lotId)`; `:1244` preconditions; `:1297` `commitDonation`; cash branch `:1339-1360`.
- **Engine mutation:** `commitDonation` writes `FoodBankIntakeState` (receipt, remainingUnits, donationStandingPoints) and calls `mirrorNeighbourStanding`; `deriveDonationLot` uses the resolved lot id as `sourceId` so an amount change cannot mint a second gain.
- **Scheduler / Night:** `resetFoodBankIntake` (community.ts:279) called from `lifecycle-night.ts:29` restores the daily cap across the year boundary while keeping receipts/points.
- **Persisted state / invariants:** `extendedSystems.foodBank`, `state.reputation`, `state.inventory`, `state.ledger`; invariants-community.ts:113 validates `standingGain >= 0`.
- **Observation / alert:** `communityReport` / `communityObservationBlock` publish `donationCount`, `intakeRemainingUnits`, band.
- **Ledger / NAV:** cash gift posts to `charity` account; donated standing portion neutralized inside `scoring.ts#environmentalQualityBreakdown` so no NAV credit is booked.
- **Source symbols:** `community.ts#resolveDonationLot:262`, `#deriveDonationTransferId:253`, `#resetFoodBankIntake:279`, `registry/community.ts#donate:1194`, `#commitDonation:218`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `neighbourSaleBlock`, `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot`, `deliver_to_coop`. Historical stage analysis above is retained.
