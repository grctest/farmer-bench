# Stage 5 — Pricing, rate curves and reputation

**Stage verdict: Fully functional.** The 2800¢ base, `1 + 1.5 × bookedShare²`
curve, 2.5× ceiling (7000¢), `ceil(rateCents/10)` quote floor and the
`0.8 + score/250` capacity-only reputation factor are all implemented exactly
and read from persisted state. No price can buy crew-days.

## Persona anchors

Seed `1`, `standard`, day 1–365. At standing 50 the factor is 1.000; the
persona compares a 2800¢ reference quote against a peak-week quote approaching
7000¢/acre and accepts only at or above the published floor.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `contractorRate = base × (1 + 1.5 × booked²)`, cap `base × 2.5` | source-verified | `commercial-helpers.ts#contractorRate` :8-18 | :16-17 exactly; `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` `contractor-capacity.ts:68` |
| `drill` base 2800, distinct from `plant` 3200 | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS` :26-36 | :35 / :34 |
| Ceiling 7000¢/acre | source-verified | source arithmetic, `contractorRate` :17 | `2800 × 2.5 = 7000` |
| Quote floor `ceil(rateCents/10)` per acre | source-verified | `machinery.ts:1111`, `:1212` | `quotedRatePerAcre = Math.ceil(rateCents/10)` |
| Offered rate must cover the quote | source-verified | `machinery.ts:1115-1128` | below-quote `VALIDATION_ERROR` |
| Reputation factor 0.8 + score/250 on **capacity only** | source-verified | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` :385-400 | :395; score clamped 0..100 :392-394; 0→0.8, 50→1.0, 100→1.2 |
| Standing read from persisted state | source-verified | `machinery.ts#contractorContext` :121-130 → `reputation.ts#getCounterpartyReputation` :84-92 | `state.reputation.counterparties.contractor` |
| Overpay neither buys capacity nor mints cash | source-verified | `contractor-capacity.ts#bookContractor` :265-283; `machinery.ts:1130` | `offeredRateCents` unused; cost is `ratePerAcre × acres`, debited once |
| Rate at 0% returns `CONTRACTOR_UNAVAILABLE` | source-verified | `commercial-helpers.ts:12-14` | `RangeError` surfaced as rejection code |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `get_contractor_market` publishes `quotes[].weeks[].baseRateCents`, `quotedRateCents`, `remainingCapacityPct`, `index`; `get_contractor_rate` (`markets.ts:195-220`) is a caller-supplied calculator (CD-09); `hire_contractor` accepts `rateCentsPerAcre`/`rate`. |
| Registration / availability predicate | `get_contractor_rate` phase `*` `markets.ts:198-202`; `get_contractor_market` phase `*`; `hire_contractor` M/A/E + external-labour gate. |
| Handler | `contractorQuotedRateCents` `contractor-capacity.ts:153-158` → `contractorRate`; `hire_contractor` quote application `machinery.ts:1111-1130`. |
| Engine mutation | Rate is stored implicitly through `amountCents` (locked cost) on the booking :1154; no rate field persists separately (CD-13). |
| Scheduler/Night caller | Night settlement charges `item.amountCents` verbatim (`coop-system.ts:419-420, 480-492`), so the locked rate is honoured once. |
| Persisted state + invariants | `state.reputation` via `adjustReputation` :119-151 (clamped :133); `state.scheduled[].amountCents`. |
| Observation / alert | `get_contractor_market` returns `contractorScore` :877-879 and `cancellationPct` :879; `get_machinery_status` quotes adjust by the same score :214-226. |
| Ledger / NAV settlement | `contractor_expense` debit / `cash` credit once at rate × acres, immediate :1317-1329 or Night `coop-system.ts:480-492`. |
| Exact source symbols | `commercial-helpers.ts#contractorRate`, `contractor-capacity.ts#BASE_RATE_CENTS#CONTRACTOR_RATE_CEILING_MULTIPLE#contractorQuotedRateCents#reputationAdjustedContractorCapacityPct#bookContractor#contractorContext`, `machinery.ts#hire_contractor`, `reputation.ts#getCounterpartyReputation`. |
| Evidence class | source-verified arithmetic; no runtime probe. |

## Gate disposition

- **Exposed / Reachable / Executed / Effective:** pass for the price/reputation mechanics.
- **Observable/recoverable:** pass — quotes and standing are published; the only divergence is *which* week is advertised (CD-04), not the rate formula.
- **Settled/durable:** pass for rate application; fractional acres can produce fractional cents (CD-05).
- **Repeatable/economical:** not verifiable; the 2800¢ reference is not an entity-profitability result.

## Related findings

CD-04, CD-05, CD-09.
