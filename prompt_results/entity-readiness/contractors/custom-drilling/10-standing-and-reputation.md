# Stage 10 — Standing and reputation consequences

## Verdict

**Partially functional** (source-verified). +2 / −3, persistence and the
0.8–1.2 capacity factor are live; the readout surfaces still disagree on
capacity/rate (F-04, F-03).

## Scope

Verify +2 honouring and −3 cancellation, that the updated score feeds the next
`reputationAdjustedContractorCapacityPct`, that 0/50/100 maps to 0.8/1.0/1.2,
and that the score is persisted and surfaced in observation/status.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Standing constants | `contractor-terms.ts#CONTRACTOR_BOOKING_SETTLE_STANDING` = 2, `#CONTRACTOR_BOOKING_CANCEL_STANDING` = −3 | Published | source-verified |
| Honour | `coop-system.ts#settleDueContractorBookings` (~line 1590) | `adjustReputation(state, COUNTERPARTY.contractor, +2, 'contractor booking honoured', clock)` | source-verified |
| Cancel | `coop-system.ts#settleBookingForfeiture` (~line 878) | `adjustReputation(..., -3, reason, clock)` | source-verified |
| Persistence | `state.reputation.counterparties['contractor']` (`reputation.ts#adjustReputation`) | Score/band/defaults persisted in state; invariant-validated | source-verified |
| Next booking reads it | `hire-contractor.ts#contractorContext` → `getCounterpartyReputation(state,'contractor').score` | Passed to `bookContractor` and the read surfaces | source-verified |
| Factor | `contractor-capacity.ts#contractorAllocationFactor` | `0.8 + score/250`; 0/50/100 → 0.8/1.0/1.2 | source-verified |
| Capacity only | `reputationAdjustedContractorCapacityPct` + `contractorAvailableCrewDays` | Reputation multiplies remaining capacity; capped by physical free days | source-verified |
| Observation | `observe-views.ts` `contractorScore`, `contractorBand`, `contractorAllocationFactor`, bookings' `standingOnSettle` / `standingOnCancel` | Surfaced in `buildObservation` | source-verified |
| Status | `get_contractor_market` `contractorScore`; observation reputation block | Surfaced | source-verified |
| Rate surfaces | `machinery.ts#contractorMarketView`, `markets.ts#get_contractor_rate`, `observe-views.ts` | Reputation also adjusts the quoted **rate** (contrary to "capacity only") → F-03 | source-verified (defect) |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| +2 on honour, −3 on cancel | source-verified | `CONTRACTOR_BOOKING_*` + adjustReputation |
| 0/50/100 → 0.8/1.0/1.2 | source-verified | `contractorAllocationFactor` |
| Next booking uses the updated score | source-verified | `contractorContext` |
| Score persisted and surfaced | source-verified | `state.reputation`, observation |
| Reputation affects capacity only | **no — rate surfaces also adjust** | F-03 |
| All read surfaces read the same score context | **no** | F-04 |

## Findings

- **F-03 (High):** reputation is applied to published rate as well as capacity.
- **F-04 (Medium):** observation/shared-market capacity strips omit NPC share
  and markers, so a standing-damaged or trusted farm sees different
  `remainingCapacityPct` across surfaces.

## Notes

- Cancelling loses 3 points; 50 → 47 is still the `neutral` band (`35..64`),
  so the effect is only visible in the 0.8–1.2 factor and any published
  `contractorAllocationFactor`.

