# Stage 10 - Standing and reputation consequences

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Fully functional.** +2 for honouring and -3 for cancellation/forfeiture are applied once, persisted, surfaced, and read back by the next booking. The 0/50/100 -> 0.8/1.0/1.2 mapping is exact. The only cross-cutting defect is that the score also changes the quoted rate (`CSP-07`), which belongs to stage 5.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| +2 for honouring | Immediate hire: `adjustReputation(..., 2, 'contractor job honoured')` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:1262-1276`); booked settlement: (`src/farmbench/engine/coop-system.ts:1427-1454`) | source-verified | Pass |
| -3 for cancellation | `settleBookingForfeiture` -> `adjustReputation(..., -3, ...)` (`coop-system.ts:787-814`); committed tests CS-04 and forfeiture | source-verified / committed-artifact | Pass |
| Applied exactly once | Settlement removes the item and dedupes by notice id (`coop-system.ts:1154-1155, 1435-1437`); CS-04 replay assertion (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:234-238`) | committed-artifact | Pass |
| The next booking reads the updated score | `contractorContext` -> `getCounterpartyReputation(state, 'contractor').score` (`hire-contractor.ts:144-153`), passed to `bookContractor` (`:546-557, 716-725`) | source-verified | Pass |
| 0/50/100 -> 0.8/1.0/1.2 | `contractorAllocationFactor` (`src/farmbench/engine/contractor-capacity.ts:522-527`); pinned by `tests/contractor-quote.test.ts:90-100` | source-verified / committed-artifact | Pass |
| Score persisted | `state.reputation.counterparties` written by `adjustReputation` (`src/farmbench/engine/reputation.ts:196-249`); clamped 0..100 (`:76-79`) | source-verified | Pass |
| Surfaced in observation/status | `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`src/farmbench/engine/observe-views.ts:5809-5811`); `get_contractor_market` returns `contractorScore` (`src/farmbench/tools/registry/machinery.ts:1974-1976`); `Observation.contractor` type (`src/farmbench/engine/observe.ts:3329-3334`) | source-verified | Pass |
| Trusted band is the persisted 85+ band | `REPUTATION_TRUSTED_MIN_SCORE = 85`; `reputationBand` returns `trusted` at >= 85 (`reputation.ts:89-100`) | source-verified | Pass |
| Standing cannot buy capacity | `contractorAvailableCrewDays` caps at physical free (`contractor-capacity.ts:464-477`) | source-verified | Pass |
| Standing cannot alter the rate | It does (`CSP-07`), see stage 5 | source-verified | Fail (cross-reference) |

## Full trace

- **Public tool/action and schema**: `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability**: machinery orders 72, 72.5, 71.9, 43.
- **Handler**: `hireContractorToolEntry.invoke`; `cancel_contractor_booking`; `settleDueContractorBookings`.
- **Engine mutation**: `reputation.counterparties.contractor.score` +/- delta with `lastReason`, day and year (`reputation.ts:232-247`).
- **Scheduler/Night caller**: booked standing moves at Night (`labor-system.ts:550-555`); immediate standing moves inline.
- **Persisted state and invariants**: score clamped to `[REPUTATION_MIN_SCORE, REPUTATION_MAX_SCORE]`; record fields are non-negative counters; state invariant hub validates the reputation shape.
- **Observation/alert**: contractor row in `reputation` observation list (sorted by counterparty id, `observe-views.ts:5411-5426`) plus the contractor block.
- **Ledger/NAV settlement**: none directly - standing only affects capacity and (currently) the rate.
- **Exact symbols**: `adjustReputation`, `getCounterpartyReputation`, `COUNTERPARTY.contractor`, `REPUTATION_TRUSTED_MIN_SCORE`, `reputationBand`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`.
- **Evidence class**: source-verified; committed-artifact for the 0.8/1.0/1.2 and +2/-3 pins.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Pass - score changes capacity allocation and is read back |
| Observable/recoverable | Pass - score and band published; a damaged score recovers by honouring future jobs (+2) |
| Settled/durable | Pass - persisted in state, validated, survives replay |
| Repeatable/economical | Pass - a second booking prices the new score |

## Assessment

The +/- standing protocol is correct, once-only and visible. The one design leak is that the score feeds the rate curve as well as capacity (`CSP-07`); the prompt and the design docs say priority only. There is also no explicit "trusted contractor" gate in `bookContractor` beyond the numeric allocation factor - `REPUTATION_TRUSTED_MIN_SCORE` is used by the band label, not by the booking decision - which is consistent with the "priority signal, not headcount" rule.
