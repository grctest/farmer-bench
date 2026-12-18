# Stage 10 — Standing and reputation consequences

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (contractor standing 50) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Fully functional.** +2/−3, persistence, the 0.8/1.0/1.2 mapping and the observation surface are all present and single-writer; the pricing leak is recorded under stage 5.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 10.1 | Honouring a booking grants +2 | source-verified | `coop-system.ts` (1427–1454) `adjustReputation(COUNTERPARTY.contractor, 2, 'contractor booking honoured')`; immediate path `hire-contractor.ts` (1262–1276) `+2 'contractor job honoured'` |
| 10.2 | Cancellation or lapse applies −3 | source-verified | `settleBookingForfeiture` (`coop-system.ts:787-814`); `cancel_contractor_booking` reuses it (`machinery.ts:2017-2022`) |
| 10.3 | The score is clamped 0..100 and persisted | source-verified | `reputation.ts#adjustReputation` (196–249), `#clampScore`; `REPUTATION_MIN_SCORE`/`MAX` (77–79) |
| 10.4 | `reputationAdjustedContractorCapacityPct` reads the updated score on the next booking | source-verified | `hire-contractor.ts#contractorContext` (144–153) reads `getCounterpartyReputation` at each call; `contractorAllocationFactor` (522–527) |
| 10.5 | 0/50/100 maps to 0.8/1.0/1.2 | source-verified | `0.8 + score/250` (526); pinned by `tests/contractor-quote.test.ts` (not run) |
| 10.6 | The score is surfaced in `buildObservation`/status | source-verified | `observe-views.ts` (5809–5811): `contractorScore`, `contractorBand` (`reputationBand`), `contractorAllocationFactor`; `get_contractor_market` returns `contractorScore` and `cancellationPct` (`machinery.ts:1974-1976`); `get_labour_status` exposes `crewPool`/recorded bookings |
| 10.11 | Trusted band uses the persisted shared threshold | source-verified | `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` = 85 (90), `#reputationBand` (93–100) |
| 10.7 | The score moves once per booking | source-verified | Settlement removes the item after the adjust; notice guard blocks replay |
| 10.8 | Standing is applied to capacity only | source-verified | **Fail** (stage 5): it also prices the rate (HL-M1) |
| 10.9 | A booking is bounded so standing cannot be farmed without limit | source-verified | 32 live bookings (`FOUNDATION_BOUNDS.maxContractorTerms`); +2 each → at most +64 from 50 |
| 10.10 | The +2/−3 are the only standing moves on this service | source-verified | No other `adjustReputation(COUNTERPARTY.contractor, ...)` in the hire/settlement path (grep of `src/farmbench` shows the two writers above) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_observation`. |
| Registration and availability predicate | As stage 1. |
| Handler | `hireContractorToolEntry`; `cancel_contractor_booking`; `settleDueContractorBookings`. |
| Engine mutation | `adjustReputation` writes `reputation.counterparties.contractor`. |
| Scheduler/Night caller | Night settlement applies the honour; the tool applies the immediate honour. |
| Persisted state and invariants | `CounterpartyReputationState {score, defaults, violations, lastUpdateYearIndex, lastUpdateDay, lastReason}`. |
| Observation/alert | `contractorScore`/`contractorBand`/`contractorAllocationFactor`; `get_contractor_market.contractorScore`. |
| Ledger/NAV settlement | Reputation itself is not valued into NAV (`reputation.ts` header note); it changes price/terms/access |
| Exact source symbols | `COUNTERPARTY.contractor`, `adjustReputation`, `getCounterpartyReputation`, `reputationBand`, `REPUTATION_TRUSTED_MIN_SCORE`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`. |
| Evidence class | source-verified. |

## Detail

Opening standing is 50 (neutral). One honoured booking takes it to 52; a cancellation to 47. With the 32-booking cap, a run that honours everything can reach 100 and a run that forfeits everything can reach 0. The observation publishes the score, band and allocation factor every round, so an agent can plan around a damaged relationship.

The one flaw is that the score also moves the rate (stage 5). At score 100 the same week is ~11% cheaper at mid-capacity; at score 0 it is ~11% dearer. That contradicts the "priority signal" documentation, but the standing mechanics themselves (moves, persistence, bounds, disclosure) are complete.

## Findings raised

- HL-M1 (Medium) — standing prices the rate as well as capacity (owned by stage 5).
