# 13 — Donation record durability across ticks

**Scope.** A donation produces a persisted non-cash record surviving the next
tick and year boundary; `get_community` reflects the standing gain;
`assertStateInvariants` rejects a second standing gain for the same transfer;
3.1 km south placement; the record never appears as a
`buildSettlementTicket` receivable.

**Stage verdict: Partially functional** (source-verified; FB-M3, FB-L6).

## Trace

| Element | Exact source |
|---|---|
| Receipt shape | `src/farmbench/engine/state/community-state.ts#DonationRecord` (`transferId`, `neighbourId`, `lotId`, `yearIndex`, `day`, `productId?`, `quantity?`, `amountCents?`, `standingGain`) |
| State container | `FoodBankIntakeState` on `FarmState.extendedSystems.foodBank` |
| Write | `commitDonation` in `registry/community.ts` |
| Night | `resetFoodBankIntake` keeps `donations` and `donationStandingPoints`; only `remainingUnits` resets |
| Year boundary | Transfer id embeds `yearIndex`; the receipt array is preserved across `resetFoodBankIntake` |
| Invariant | `assertFoodBankIntake` rejects duplicate `transferId` records (throws) and validates each receipt's fields; `assertStateInvariants` runs on every `runTick` |
| Observation | `communityReport.donations` (full), `communityObservationBlock.donationCount/intakeRemainingUnits`, `buildObservation.externalities.neighbours[].donationHistory` (last 8) |
| Standing read-back | `get_community` neighbour row reports `standing`, `band`, `donatedPoints`, `pricedStanding` |
| Placement | Catalog `distance_km: 3.1`, `bearing: "south"` — a real nearby neighbour; donation has no distance cap (only `town` is capped at `TOWN_DONATION_MAX_DISTANCE_KM = 5`) |
| Receivable boundary | Product gift posts no ledger row; no `buildSettlementTicket` call in `donate`; the record is not a receivable |

## Evidence matrix

| Claim | Class |
|---|---|
| Receipt is persisted in state and survives Night | source-verified |
| Receipt survives a year boundary | source-verified (test FB-04 reads it forward) |
| Duplicate transfer id is rejected | source-verified |
| `get_community` reflects standing gain and donations | source-verified |
| 3.1 km south placement is real | source-verified |
| Never a settlement-ticket receivable | source-verified |
| Receipt count is unbounded → invariant cap | source-verified (FB-M3) |
| `pricedStanding` readout drift | source-verified (FB-L6) |
| Runtime year-boundary snapshot | not re-probed |

## Findings

FB-M3 (unbounded receipts), FB-L6 (readout drift).
