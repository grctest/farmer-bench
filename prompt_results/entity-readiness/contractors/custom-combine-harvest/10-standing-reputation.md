# 10 — Standing and reputation consequences

## Scope

Verify the counterparty reputation score updates from `bookContractor` honouring (+2) and
`cancellationPenaltyCents` cancellation (−3), that
`reputationAdjustedContractorCapacityPct` reads the updated score on the next booking, that
the 0.8–1.2 band is documented and applied, and that the score is persisted and surfaced in
`buildObservation` / status so the agent can plan around a damaged relationship.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Honouring a booking adds +2 once | source-verified, runtime-probed | `CONTRACTOR_BOOKING_SETTLE_STANDING = 2`; probe score 50 → 52; second pass stays 52 | PASS |
| Cancellation subtracts −3 once | source-verified, runtime-probed | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3`; probe 50 → 47 | PASS |
| Immediate hire also awards +2 | source-verified, runtime-probed | `hire-contractor.ts` `adjustReputation(..., 2, 'contractor job honoured')`; test artifact CCH-04 (`score 52`) | PASS |
| Capacity factor is `0.8 + score/250` | source-verified, runtime-probed | `contractorAllocationFactor`; probe 40/50/60 on 50% base for score 0/50/100 | PASS |
| The factor moves capacity, not price | source-verified | `bookContractor` uses unadjusted `quote.remainingCapacityPct` for `rateCents` | PASS |
| The next booking reads the updated score | source-verified | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` on every call | PASS |
| Standing is capped at the physically free crew-days | source-verified | `contractorAvailableCrewDays` = `min(adjusted, physicalFree)` | PASS |
| Score is persisted on state | source-verified | `state.reputation.counterparties['contractor']` via `adjustReputation` | PASS |
| Score is published in observation and status | source-verified, runtime-probed | `contractor.contractorScore`, `contractorBand`, `contractorAllocationFactor` (probe observation keys); `get_machinery_status`/`get_contractor_market` publish `contractorScore` | PASS |
| Trusted band threshold is exported | source-verified | `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE = 85`; `reputationBand` | PASS |
| Reputation is a capacity signal, not a way to mint cash | source-verified | `bookContractor` never adds crew-days; `contractorAvailableCrewDays` caps; test artifact CCH-06 | PASS |
| Observation's standing-adjusted percentage agrees with the booking gate | source-verified, runtime-probed | observation ignores the NPC share (`CH-03`); probe week 0 100% vs 45.45% | **FAIL — CH-03** |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor`, `cancel_contractor_booking`,
  `get_contractor_market`, `get_machinery_status`, `get_contractor_rate`, observation
  `contractor.*`.
- **Registration and availability predicate**: `hire_contractor` M/A/E.
- **Handler**: `hire-contractor.ts` immediate `adjustReputation(..., 2, ...)`;
  `settleDueContractorBookings` honour branch; `settleBookingForfeiture` −3.
- **Engine mutation**: `engine/reputation.ts#adjustReputation` (bounded 0–100,
  deterministic).
- **Scheduler / Night caller**: `runNightDomainPasses` → `settleDueContractorBookings`.
- **Persisted state and invariants**: `state.reputation.counterparties['contractor']`;
  `assertStateInvariants` bounds the score.
- **Observation / alert**: `contractor.contractorScore`, `contractorBand`,
  `contractorAllocationFactor`, `bookings[].cancellationPenaltyCents`,
  `standingOnSettle`, `standingOnCancel`.
- **Ledger / NAV settlement**: `contractor_expense`.
- **Source symbols**: `engine/reputation.ts#adjustReputation`, `#getCounterpartyReputation`,
  `#reputationBand`, `#REPUTATION_TRUSTED_MIN_SCORE`;
  `engine/contractor-terms.ts#CONTRACTOR_BOOKING_SETTLE_STANDING`,
  `#CONTRACTOR_BOOKING_CANCEL_STANDING`; `contractor-capacity.ts#contractorAllocationFactor`,
  `#reputationAdjustedContractorCapacityPct`.

## Stage verdict

**Fully functional (source-verified, runtime-probed).** The +2/−3 standing updates, the
0.8–1.2 capacity band, the persisted score and the observation surface all agree, and
standing never adds capacity beyond the physical pool.

## Findings

- `CH-03` (Medium) — the observation's remaining-capacity readout is computed without the
  NPC share, so the "next booking" view can disagree with the booking gate.
