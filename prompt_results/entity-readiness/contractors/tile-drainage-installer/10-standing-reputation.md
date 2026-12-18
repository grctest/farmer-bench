# Stage 10 — Standing and reputation consequences

**Question:** do honour (+2) and cancellation (−3) move a persisted contractor score exactly once, does the next booking read the updated score, and 0/50/100 map to 0.8/1.0/1.2 capacity, with the score surfaced to the agent?

**Verdict: Pass on the mechanic and persistence; the honour award is also granted when a booked tiling failed to install anything (TDI-H1), and the trust-adjusted capacity in hints is uncapped (TDI-M2).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Honour +2 | `hire-contractor.ts` `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor job honoured')`; `coop-system.ts` `adjustReputation(..., 2, 'contractor booking honoured', clock)` | source-verified | Pass once; **also on no-effect settlement, TDI-H1** |
| Cancellation −3 | `coop-system.ts#settleBookingForfeiture` `adjustReputation(..., -3, reason, clock)` | source-verified | Pass |
| Score is bounded 0..100 | `src/farmbench/engine/reputation.ts#adjustReputation` → `clampScore` (0..100) | source-verified | Pass |
| Score persists | `state.reputation.counterparties['contractor']` record with score, lastUpdateYearIndex/Day | source-verified | Pass |
| Next booking reads the updated score | `hire-contractor.ts#contractorContext` calls `getCounterpartyReputation` from state every invocation | source-verified | Pass |
| 0/50/100 → 0.8/1.0/1.2 | `#contractorAllocationFactor = 0.8 + clamp(score,0,100)/250` | source-verified | Pass |
| Factor applies to capacity only | `reputationAdjustedContractorCapacityPct` multiplies remaining capacity; the factor itself never changes `poolCrewDays` | source-verified | Pass (the rate then moves with capacity - see stage 5) |
| Trusted band | `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE = 85`; `#reputationBand`; `observe-views.ts` `contractorBand: reputationBand(contractorScore)` | source-verified | Pass |
| Score surfaced in observation | `observe-views.ts` `contractorScore`, `contractorBand`, `contractorAllocationFactor`; `get_contractor_market` returns `contractorScore`; `get_reputation` tool | source-verified | Pass |
| Standing does not change the seeded NPC booked share | `contractorBookedShare` is seed-only; standing enters only in the adjusted view | source-verified | Pass |

## Full trace

1. **Writers.** For the tiling service, the immediate hire adds +2 after a successful install. The booked settlement adds +2 after posting the cost. Cancellation, lapse, missed window and deferral exhaustion call `settleBookingForfeiture`, which subtracts 3. The same `contractor` counterparty key is also written by the custom-work path (`src/farmbench/engine/finance.ts#recordCustomWorkSale`, `#applyCustomWorkStandingHit`) and read by `src/farmbench/engine/custom-job-market.ts`; that is outside the tiling service but means the score is a shared contractor relationship, not a tiling-only counter.
2. **Once-only.** `adjustReputation` is called once per event; the booking is removed in the same state, and the settlement notice id is a dedupe guard. A replay of the same pre-state is deterministic, not additive.
3. **Reader.** `contractorContext` returns the persisted score; `contractorAdjustedRemainingPct` feeds `contractorAllocationFactor`; `contractorAvailableCrewDays` caps the result at physically free days.
4. **Surfaces.** Observation `contractor.contractorScore`, band and allocation factor; `get_contractor_market.contractorScore`; `get_reputation` for the raw record. The agent can therefore see a damaged relationship (after cancel) or a trusted installer before planning.
5. **Defect.** Because the booked tiling path does not check whether the tile was actually installed before the +2, a no-effect settlement still improves standing (TDI-H1).

## Stage findings

- **TDI-H1 (High)** covers the misplaced +2.
- **TDI-M2 (Medium)** covers the uncapped trust-adjusted hint.
- No separate standing defect was found: +2/−3 are applied once, persisted and read back.
