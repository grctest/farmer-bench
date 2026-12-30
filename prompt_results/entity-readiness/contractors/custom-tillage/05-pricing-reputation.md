# Stage 05 — Pricing, rate curves and reputation

**Verdict: Partially functional (source-verified).**
The 2500¢ base, quadratic booked-share curve, 2.5× (6250¢) ceiling, dime
rounding, quote floor, and reputation-as-allocation not price are all implemented
in the engine. The published read surfaces compute their quote from a different
remaining-capacity input than the one `bookContractor` charges (F-01), so the
discoverable price can disagree with the actual price.

## Evidence matrix

| Requirement | Public tool / action | Implementation | Persisted state | Observation | Source symbol | Class |
|---|---|---|---|---|---|---|
| 2500¢ base | quote `baseRateCents` | `BASE_RATE_CENTS.till = 2500` | — | `baseRateCents` | `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS` | source-verified |
| rate = base×(1+1.5×booked²), cap 2.5× | `quotedRateCents` | `contractorRate(base, remaining)`: `booked = 1 - remaining/100`; `ceil(rate/10)*10`; `min(base*2.5, …)` | — | `quotedRateCents` | `src/farmbench/engine/commercial-helpers.ts#contractorRate` | source-verified |
| Ceiling constant 2.5 / 6250¢ | — | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`, re-exported by capacity module | — | — | `#CONTRACTOR_RATE_CEILING_MULTIPLE` | source-verified |
| Quote ceiling / floor | `hire_contractor` offered rate | offered rate must be whole cents ≥ quote; below → `VALIDATION_ERROR`; above → `ignoredArgs` and charged the quote | — | `quotedRatePerAcre` | `hire-contractor.ts:669`, `:876` | source-verified |
| Quote rounded up to whole dimes | quotes | `Math.ceil(rate/10)*10` | — | `quotedRateCents % 10 === 0` (tested) | `commercial-helpers.ts#contractorRate` | source-verified |
| `contractorQuotedRateCents` delegates | quote helper | calls `contractorRate`; `contractorWeekQuote` returns 0 at 0% to avoid the throw | — | quote | `contractor-capacity.ts#contractorQuotedRateCents` | source-verified |
| 0% guard | `contractorRate` | `remainingCapacityPct <= 0` throws `RangeError('CONTRACTOR_UNAVAILABLE')`; booking path returns the structured failure instead | — | — | `commercial-helpers.ts#contractorRate` | source-verified |
| Reputation factor 0.8 + score/250 | capacity only | `contractorAllocationFactor` clamps score 0..100; 0→0.8, 50→1.0, 100→1.2 | `state.reputation.counterparties.contractor.score` | `contractorAllocationFactor` | `contractor-capacity.ts#contractorAllocationFactor` | source-verified |
| `reputationAdjustedContractorCapacityPct` | booking capacity | applies the factor to remaining capacity; `contractorAvailableCrewDays` additionally caps at physically free | — | `remainingCapacityPct` | `#reputationAdjustedContractorCapacityPct`, `#contractorAvailableCrewDays` | source-verified |
| Overpay does not buy capacity or mint cash | offered rate | offer never enters capacity or cost; cost is `round(quoteRate × acres)` | ledger once | `ignoredArgs` | `#bookContractor`, `hire-contractor.ts:893` | source-verified |
| Standing read from persisted state | all surfaces | `contractorContext` reads `getCounterpartyReputation(state,'contractor').score` | `reputation.counterparties` | `contractorScore` | `hire-contractor.ts#contractorContext` | source-verified |

## Trace

1. `contractorWeekQuote(seed, 'till', week, year)` computes pool, seeded booked
   crew-days, remaining pct, base 2500 and `quotedRateCents =
   contractorQuotedRateCents(2500, remainingPct)`. At full remaining this is 2500;
   as remaining falls, the booked share rises quadratically to the 6250 ceiling.
2. `bookContractor` recalculates the reputation- and booking-adjusted remaining
   percentage and available crew-days for the gate, but then prices the booking
   from `quote.remainingCapacityPct` (the seeded-only share) — deliberately, per
   the in-code comment that "standing changes queue priority, never price".
3. The read surfaces (`get_machinery_status`, `get_contractor_market`,
   `get_shared_market`, competitor view, observation) instead pass the adjusted
   remaining percentage into `contractorQuotedRateCents`. That is the origin of
   F-01: the publish surfaces and the charge surface use different inputs.
4. Caller offers: `hire_contractor` validates a whole-cent offer against the
   quote it will charge; an offer above the quote is discarded and echoed in
   `ignoredArgs`, never charged. No path accepts an offer to increase crews:
   `bookContractor` computes `availableCrewDays` independently of
   `offeredRateCents`.
5. Reputation is persistent and bounded by `adjustReputation` (`clampScore` 0..100).
   The 0.8/1.0/1.2 endpoints are exercised by the `contractor-quote` and CT-09
   regression tests in the repo.

## Findings

- **F-01 (High):** after a standing change (honoured +2, cancelled −3) or any
  existing farm booking in the week, the published quote and the charged rate
  diverge. In the post-honour case the published quote is lower than the charged
  rate, so an agent that offers the published quote is refused with
  `VALIDATION_ERROR`. Fix: publish the seeded `quote.quotedRateCents` (or charge
  the same adjusted quote), and add a quote-equals-charge regression.
