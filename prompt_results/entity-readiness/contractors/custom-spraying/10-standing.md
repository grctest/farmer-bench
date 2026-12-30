# Stage 10 — Standing and reputation consequences

Status: **functional in source**. The +2 honouring and −3 cancellation deltas are applied once, persisted, read on the next booking, and exposed in observation. The `0.8 + score/250` factor is applied to capacity only. The quote surface still mis-prices that capacity (F2), which means standing visibly changes the displayed rate even though the booking gate charges a different one.

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Honouring delta | `CONTRACTOR_BOOKING_SETTLE_STANDING = 2`; Night settlement calls `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` once (row removed, notice id guard) | source-verified |
| Cancellation delta | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3`; `settleBookingForfeiture` applies it once via `adjustReputation`; `cancel_contractor_booking` routes to the same helper | source-verified |
| Immediate honour | Immediate `hire_contractor` applies +2 once on success (the only standing delta on that path) | source-verified |
| Persisted score | Reputation is stored in `state.reputation.counterparties.contractor` and survives ticks/snapshots | source-verified |
| Read on next booking | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` and passes `contractorScore` into `bookContractor`/`contractorAvailableCrewDays` | source-verified |
| Capacity factor | `contractorAllocationFactor(score) = 0.8 + score/250`, clamped 0..100: 0→0.8, 50→1.0, 100→1.2; `reputationAdjustedContractorCapacityPct` applies it to the seeded remaining percentage only | source-verified |
| Physically capped | `contractorAvailableCrewDays` returns `min(floor(adjusted% × pool), floor(physicalFree% × pool))`, so standing can prioritise but never create crew-days | source-verified |
| Price neutrality | `bookContractor` computes the locked rate from `quote.remainingCapacityPct` (raw), so standing does not change the locked rate; the public quote surface incorrectly blends it (F2) | source-verified |
| Trusted band | `REPUTATION_TRUSTED_MIN_SCORE = 85`; `reputationBand` marks ≥85 trusted; observation publishes `contractorBand` | source-verified |
| Observation disclosure | `buildObservation` exposes `contractorScore`, `contractorBand`, `contractorAllocationFactor`, `npcContractorCapacityPct`, `bookingsRemainingCapacityPct`; `get_contractor_market` also returns `contractorScore` | source-verified |
| No double count | A booking settles once and its row is removed; cancellation and forfeiture share one `settleBookingForfeiture` path | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_machinery_status`, `get_shared_market`, `buildObservation`. |
| Registration / availability predicate | As in stages 1/4; no extra standing gate. |
| Handler | `hireContractorToolEntry`; `cancel_contractor_booking`; `contractorContext`; `contractorMarketView`. |
| Engine mutation | `adjustReputation` on `state.reputation.counterparties.contractor`; `reputationAdjustedContractorCapacityPct` pure read. |
| Scheduler / Night caller | `settleDueContractorBookings` applies settlement standing; `settleBookingForfeiture` applies cancellation/forfeiture standing. |
| Persisted state & invariants | `reputation.counterparties.contractor` (score 0..100, last reason/day/year). `adjustReputation` clamps score to 0..100. |
| Observation / alert | `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor`, `npcContractorCapacityPct`. A lowered score is visible after the observation is rebuilt. |
| Ledger / NAV settlement | Reputation is not valued into NAV; it only changes allocation and (currently, in the quote display) the published rate. |
| Exact source symbols | `engine/reputation.ts#COUNTERPARTY`, `#adjustReputation`, `#getCounterpartyReputation`, `#reputationBand`, `#REPUTATION_TRUSTED_MIN_SCORE`; `engine/contractor-capacity.ts#contractorAllocationFactor`, `#reputationAdjustedContractorCapacityPct`, `#contractorAdjustedRemainingPct`, `#contractorAvailableCrewDays`; `engine/contractor-terms.ts#CONTRACTOR_BOOKING_SETTLE_STANDING`, `#CONTRACTOR_BOOKING_CANCEL_STANDING`; `engine/coop-system.ts#settleDueContractorBookings`, `#settleBookingForfeiture`; `tools/registry/machinery/hire-contractor.ts#contractorContext`; `engine/observe-views.ts` contractor block. |
| Evidence class | source-verified |

## Notes

- `+2` is the reward both for a settled booked job and for an immediate hire; `−3` is applied by both explicit cancellation and a lapsed/unfulfilled booking.
- `contractorAllocationFactor` is also published, so an agent can predict how its standing scales the capacity percentage; however the published *price* (`quotedRateCents`) is computed from the adjusted remainder and does not match the locked rate (F2). This can mislead an agent about the cost of a trusted relationship.
- At score 100 the factor is 1.2, but the available crew-days cap is the physical pool; capacity cannot exceed the seeded region.
