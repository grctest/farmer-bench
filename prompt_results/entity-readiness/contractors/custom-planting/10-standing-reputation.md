# Stage 10 - Standing and reputation consequences

**Gate:** +2 for honouring and -3 for cancellation from `bookContractor`/`cancellationPenaltyCents`; `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking; 0/50/100 standing maps to 0.8/1.0/1.2 capacity; the score is persisted and surfaced in `buildObservation`/status.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 10.1 | Honouring gives +2 | Settlement: `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` (`src/farmbench/engine/coop-system.ts:1427-1454`); immediate hire also +2 (`hire-contractor.ts:1262-1276`) | source-verified |
| 10.2 | Cancellation/lapse gives -3 | `settleBookingForfeiture` (`coop-system.ts:785-815`) | source-verified |
| 10.3 | The score is bounded and persisted | `adjustReputation` clamps through `clampScore` and writes `state.reputation.counterparties` (`src/farmbench/engine/reputation.ts:196-249`); invariant bounds 0..100 (`invariants-community.ts:199-229`); `COUNTERPARTY.contractor = 'contractor'` (`reputation.ts:32`) | source-verified |
| 10.4 | The next booking reads the updated score | `contractorContext` calls `getCounterpartyReputation(state, 'contractor')` on each invocation (`hire-contractor.ts:144-153`); `getCounterpartyReputation` falls back to neutral 50 (`reputation.ts:136-147`) | source-verified |
| 10.5 | 0/50/100 maps to 0.8/1.0/1.2 | `contractorAllocationFactor = 0.8 + score/250` (`contractor-capacity.ts:522-527`), applied by `reputationAdjustedContractorCapacityPct` (535-547) | source-verified (arithmetic) |
| 10.6 | The score is surfaced in observation | `contractorScore`, `contractorBand` (`reputationBand`), `contractorAllocationFactor` in the observation contractor block (`observe-views.ts:5809-5811`); `get_contractor_market` returns `contractorScore` (`machinery.ts:1974-1975`); `get_shared_market` returns `contractorScore` (`foundation.ts:1002-1009`) | source-verified |
| 10.7 | Trusted band uses the shared constant | `REPUTATION_TRUSTED_MIN_SCORE = 85` (`reputation.ts:90`) feeds `reputationBand` (92-100), published as `contractorBand` | source-verified |
| 10.8 | Standing is not valued into NAV | `reputation.ts` header: "Nothing here is valued into NAV; it only changes prices, terms and access" (`reputation.ts:1-5`) | source-verified |

## Full trace

- **Public tool / action / schema:** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_shared_market`, `get_machinery_status`, `get_reputation`.
- **Registration / availability predicate:** machinery group.
- **Handler:** `adjustReputation` callers in `settleDueContractorBookings`, `settleBookingForfeiture` and the immediate hire branch.
- **Engine mutation:** one reputation record write per event.
- **Scheduler / Night caller:** labor Night pass for the booking path; immediate path in the tool.
- **Persisted state / invariants:** `state.reputation.counterparties['contractor']` with `score`, `defaults`, `violations`, `lastUpdateYearIndex`, `lastUpdateDay`, `lastReason`; `assertReputation`.
- **Observation / alert:** observation contractor block; `get_reputation` read.
- **Ledger / NAV settlement:** none (reputation is not a NAV asset).
- **Exact source symbols:** `COUNTERPARTY`, `DEFAULT_REPUTATION_SCORE`, `REPUTATION_TRUSTED_MIN_SCORE`, `reputationBand`, `adjustReputation`, `getCounterpartyReputation`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`.
- **Evidence class:** source-verified.

## Assessment

**Pass.** The +2/-3 protocol is applied exactly once per event on live paths, the score is persisted and validated, the next booking reads it, and the 0.8/1.0/1.2 mapping is exact. The score is disclosed in every contractor readout. The only structural note is that standing has no NAV value, so the +2 benefit is purely future capacity/rate access.
