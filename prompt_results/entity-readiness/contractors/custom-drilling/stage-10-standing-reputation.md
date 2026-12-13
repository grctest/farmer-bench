# Stage 10 - Standing and reputation consequences

Verdict: **Fully functional** (one Low: standing also changes price - DRL-12).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| +2 on honouring | settlement `adjustReputation(state, COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` | source-verified: `src/farmbench/engine/coop-system.ts:1254-1271` |
| -3 on cancellation/forfeiture | `settleBookingForfeiture` applies -3 with the reason | source-verified: `coop-system.ts:607-639` |
| Persisted score read on the next booking | `contractorContext` calls `getCounterpartyReputation(state, 'contractor').score` for every quote/booking | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:143-152`; `src/farmbench/engine/reputation.ts:144-155` |
| 0/50/100 -> 0.8/1.0/1.2 | `0.8 + clamp(score)/250` | source-verified: `src/farmbench/engine/contractor-capacity.ts:499-522` |
| Bounded score | `REPUTATION_MIN_SCORE`/`MAX_SCORE` with `clampScore` | source-verified: `reputation.ts` (score clamp) |
| Surfaced to the agent | observation contractor block publishes `contractorScore` and `contractorBand`; `get_contractor_market` publishes `contractorScore` | source-verified: `src/farmbench/engine/observe-views.ts:5011-5021`; `src/farmbench/tools/registry/machinery.ts:1977-1985` |
| Standing changes capacity only | the factor is applied to the allocable pct, but that pct also feeds the quote, so standing changes price too | source-verified: `contractor-capacity.ts:311-352,499-522` (DRL-12) |
| Durable across year boundary | `state.reputation.counterparties['contractor']` is ordinary persisted state | source-verified: `reputation.ts:131-155` |

## Notes

- The counterparty key is `contractor`; there is no separate `drill_contractor` relationship, so all contractor services share one standing.
- `reputationTermsMultiplier` is not used on the contractor path; only the capacity factor and the quote are.
