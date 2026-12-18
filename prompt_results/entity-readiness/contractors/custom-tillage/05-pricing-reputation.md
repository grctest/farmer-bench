# Stage 5 — Pricing, rate curves and reputation

**Verdict: Partial.** The published curve is exactly the documented `2,500 × (1 + 1.5 × bookedShare²)` capped at 2.5×, and an over-market offer cannot buy capacity or raise the charge. But the reputation factor is applied to the remaining-capacity number that *prices* the job, so standing changes the rate as well as capacity.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 5.1 | Base till rate is 2,500¢/acre | source-verified | `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS.till` L87 |
| 5.2 | `contractorRate(base, remaining) = min(base × 2.5, ceil(base × (1 + 1.5 × (1 − remaining/100)²)/10) × 10)`; it throws at `remaining <= 0` | source-verified | `src/farmbench/engine/commercial-helpers.ts#contractorRate` L16–29; `#CONTRACTOR_RATE_CEILING_MULTIPLE` L13 |
| 5.3 | Endpoint arithmetic: booked share 0 → 2,500; 0.5 → 3,440; 1.0 → 6,250 (ceiling) | source-verified (arithmetic) | same |
| 5.4 | `contractorQuotedRateCents` is a thin delegate to `contractorRate` | source-verified | `contractor-capacity.ts` L213–218 |
| 5.5 | The quote is rounded to whole dimes (10¢), so the charged cents/acre is a multiple of 10 | source-verified | `commercial-helpers.ts` L27 |
| 5.6 | A caller offer below the quote is refused; an offer above it is ignored and the quote is charged | source-verified | `hire-contractor.ts` L539–612, L748–777 |
| 5.7 | `reputationAdjustedContractorCapacityPct` multiplies remaining capacity by `0.8 + score/250`, clamped to 0–100 | source-verified | `contractor-capacity.ts` L522–547 |
| 5.8 | Score 0/50/100 maps to factor 0.8/1.0/1.2 and the reading comes from persisted counterparty reputation | source-verified | `contractorAllocationFactor` L522–527; `hire-contractor.ts#contractorContext` L144–153; `src/farmbench/engine/reputation.ts#getCounterpartyReputation` L136–147 |
| 5.9 | `bookContractor` prices from the **reputation-adjusted** remaining percentage, not the physical share | source-verified | `contractor-capacity.ts` L389–405 |
| 5.10 | `bookContractor` does cap the bookable crew-days at the physical free days, so standing cannot book more than the pool holds | source-verified | `contractor-capacity.ts#contractorAvailableCrewDays` L464–477; `bookContractor` L397–401 |
| 5.11 | The market read surfaces the same reputation-adjusted rate (`quotedRateCents`) | source-verified | `src/farmbench/tools/registry/machinery.ts` L463–488 |
| 5.12 | No path mints cash from an offer: the ledger amount is `round(ratePerAcre × acres)` with `ratePerAcre` the quote | source-verified | `hire-contractor.ts` L604–613, L748–751, L777 |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor` (`rate`, `rateCentsPerAcre`); reads `get_contractor_rate`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability predicate.** As Stage 1.
- **Handler.** `hireContractorToolEntry.tool.invoke`; quote helpers in `contractor-capacity.ts`.
- **Engine mutation.** Reputation is read (`getCounterpartyReputation`) for pricing and capacity; it is written only by the honour/cancel paths (Stage 10).
- **Scheduler/Night caller.** Booked settlement charges `item.amountCents` (the locked quote × acres), never a re-derived rate.
- **Persisted state and invariants.** `contractorScore` is persisted in `state.reputation`; the locked `ratePerAcreCents` and `amountCents` persist on the booking.
- **Observation/alert.** `contractorScore`, `contractorBand`, `contractorAllocationFactor` are published (`observe-views.ts` L5809–5811); the market view publishes per-week `quotedRateCents`.
- **Ledger/NAV.** Charge = quote × acres; no separate fee.
- **Exact source symbol.** `contractorRate`, `reputationAdjustedContractorCapacityPct`, `contractorAllocationFactor`.
- **Evidence class.** source-verified; `tests/unit/engine/commercial-helpers.test.ts` exists but was not run.

## Findings

- **CT-06 (Medium)** standing prices the rate, not only capacity.

## Assessment

- The curve itself matches the intent: base 2,500¢/acre, quadratic in booked share, capped at 6,250¢/acre, whole-dime rounding.
- Overpaying neither buys capacity nor raises the locked cost; the anti-exploit is real in `bookContractor` and again in the handler.
- The deviation is that `remainingCapacityPct` fed to `contractorRate` already includes the 0.8–1.2 standing factor. A score-100 farm therefore pays a lower rate for the same physical scarcity than a score-50 farm, and a score-0 farm pays more. The documentation describes standing as a priority/allocation signal on capacity only.
