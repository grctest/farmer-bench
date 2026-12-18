# Stage 10 — Standing and reputation consequences

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: are +2 for honouring and −3 for cancellation applied once, does the capacity helper read the updated score on the next booking, does 0/50/100 map to 0.8/1.0/1.2, and is the score persisted and surfaced so the agent can plan around a damaged relationship?

**Stage result: Pass with a Medium finding.** The deltas, persistence, next-booking read and the 0/50/100 mapping are correct. The same score also changes the charged rate (TRK-M4), and `get_machinery_status` does not publish the score (it is published by `get_contractor_market`, `get_shared_market` and the observation).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Honour applies +2 | source-verified | `hire-contractor.ts` (1262-1276); `coop-system.ts` (1427-1454) | Pass |
| Cancellation applies −3 | source-verified | `coop-system.ts#settleBookingForfeiture` (787-814) | Pass |
| Each applies at most once per booking | source-verified | Item removal plus notice dedupe (coop-system 1154-1155, 1435-1437); dispatcher idempotency for the immediate path | Pass |
| The next booking reads the updated score | source-verified | `hire-contractor.ts#contractorContext` (143-153) reads live `state.reputation` | Pass |
| 0/50/100 maps to 0.8/1.0/1.2 | source-verified | `contractor-capacity.ts#contractorAllocationFactor` (521-527), `#reputationAdjustedContractorCapacityPct` (535-547) | Pass (clamped at 100% capacity) |
| The score is persisted | source-verified | `state.reputation.counterparties.contractor`; `reputation.ts#createReputationState` (517-526) | Pass |
| The score is surfaced in observation | source-verified | `observe-views.ts#buildObservationTail` (5809-5811): `contractorScore`, `contractorBand`, `contractorAllocationFactor` | Pass |
| The score is surfaced in machinery status | source-verified | `get_machinery_status` data has `contractor: { weekIndex, quotes }` only (machinery.ts 666-...); `get_contractor_market` publishes `contractorScore` (1974-1975) | Partial |
| The standing factor changes capacity only | source-verified | Rate is priced from the adjusted remaining (bookContractor 390-405; market view 467-471) | Fail (TRK-M4) |
| The trusted band uses the published threshold | source-verified | `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE = 85` (line 90); `reputationBand` (93-100) | Pass (band label only; the contractor factor uses the raw score) |

## Full trace

- **Public tool/action and schema.** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_machinery_status`; observation.
- **Registration and availability predicate.** As stage 4.
- **Handler.** `hireContractorToolEntry`; `cancel_contractor_booking`; `settleDueContractorBookings`; `settleBookingForfeiture`.
- **Engine mutation.** `adjustReputation(state, 'contractor', ±delta, reason)` writes the bounded 0..100 score (`reputation.ts#adjustReputation`).
- **Scheduler/Night caller.** Booked path at Night; immediate/cancel in the tool call.
- **Persisted state and invariants.** Score clamped by `clampScore` (529-535); persisted in `FarmState.reputation`.
- **Observation/alert.** `contractorScore`, `contractorBand`, `contractorAllocationFactor`; forfeiture notice says "contractor standing -3".
- **Ledger/NAV settlement.** Reputation is not valued into NAV (`reputation.ts` header, lines 1-5).
- **Exact source symbols.** `adjustReputation`, `COUNTERPARTY.contractor`, `getCounterpartyReputation`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `REPUTATION_TRUSTED_MIN_SCORE`, `reputationBand`.
- **Evidence class.** source-verified. No runtime probe.

## Stage findings

- **TRK-M4 (Medium)** — standing also discounts the rate.

## Stage verdict

The reward/penalty loop is real, persisted and read back on the next booking; the only defect is that the score's economic reach is wider than the documented capacity-only scope.
