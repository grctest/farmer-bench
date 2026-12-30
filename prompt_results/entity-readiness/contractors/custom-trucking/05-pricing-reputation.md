# Stage 05 — Pricing, rate curves and reputation

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

- `contractorRate` implements
  `base × (1 + 1.5 × bookedShare²)`, rounded up to whole 10c and capped at
  `CONTRACTOR_RATE_CEILING_MULTIPLE` = 2.5× (2250¢/acre for trucking).
- A quote is published per acre; an offered rate at or above the quote is
  accepted (and ignored for pricing); below-quote is rejected.
- `reputationAdjustedContractorCapacityPct` applies `0.8 + score/250`
  (0 → 0.8, 50 → 1.0, 100 → 1.2) to capacity only, from persisted state;
  overpaying cannot buy capacity or mint cash.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rate formula | `booked = 1 - remainingPct/100; rate = base * (1 + 1.5*booked**2)` — `commercial-helpers.ts#contractorRate` | source-verified |
| Rounding | `Math.ceil(rate / 10) * 10` | source-verified |
| Ceiling | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5`; `Math.min(base*2.5, ...)` — `commercial-helpers.ts` | source-verified |
| Trucking ceiling | 900 × 2.5 = 2250¢/acre | source-verified |
| Zero capacity throws | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` when `remainingCapacityPct <= 0` | source-verified |
| Quote helper | `contractorQuotedRateCents(base, remainingPct)` delegates to `contractorRate` | source-verified |
| Quote floor gate | `offeredRate < quotedRatePerAcre` → `VALIDATION_ERROR` with `quotedRatePerAcre` — `hire-contractor.ts` | source-verified |
| Over-market offer charged quote | `ratePerAcre = quotedRatePerAcre`; higher offer echoed in `ignoredArgs` | source-verified |
| Standing factor | `contractorAllocationFactor(score) = 0.8 + clamp(score,0,100)/250` — `contractorAllocationFactor` | source-verified |
| Capacity-only application | `reputationAdjustedContractorCapacityPct` multiplies only `remainingCapacityPct`; `contractorAvailableCrewDays` also caps at the physically free days — `contractorAvailableCrewDays` | source-verified |
| Standing read from persisted state | `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` | source-verified |
| Price not affected by standing | `bookContractor` computes `rateCents` from `quote.remainingCapacityPct` (seeded market), not adjusted capacity | source-verified |
| Market quote equals charged rate | `contractorMarketView` → `publishedRatePerAcreCents(service, quote.baseRateCents, adjusted)`; same `contractorQuotedRateCents` — `machinery.ts` | source-verified |

## Complete trace (stage 05)

- **Public tools / actions** — quotes through `get_contractor_market`,
  `get_machinery_status`, `get_shared_market`, observation; booking through
  `hire_contractor`.
- **Schema** — `hire_contractor` accepts `rateCentsPerAcre` (or `rate`);
  `quotedRatePerAcre` / `ratePerAcre` are returned.
- **Availability** — quote reads `*`; hire `M/A/E` and external-labour gated.
- **Handler** —
  - `contractorWeekQuote`: computes `remainingCapacityPct` from seeded pool and
    seeded booked share, sets `quotedRateCents = 0` when 0% else
    `contractorQuotedRateCents`.
  - `hireContractorToolEntry`: after `bookContractor` succeeds, compares
    `offeredRate` to `quotedRatePerAcre`; charges `quotedRatePerAcre × acres`.
    For `tiling` it uses `tilingRatePerAcre`.
  - `contractorMarketView`: applies `contractorAdjustedRemainingPct` then
    quotes the same helper.
- **Engine mutation** — `bookContractor` returns a `ContractorBooking` with
  `locked`, `rateCents`, `quotedRateCents`, optional `offeredRateIgnoredCents`.
- **Scheduler/Night** — none for pricing; settlement posts `amountCents`
  (already derived from quote × acres).
- **Persisted state / invariants** — `ratePerAcreCents` and
  `contractorSpec.ratePerAcreCents` persist; `amountCents` is a safe integer
  (validated in `assertScheduledItems`).
- **Observation / alert** — quote blocks carry `quotedRateCents`,
  `remainingCapacityPct`, `bookedCrewDays`, `poolCrewDays`, `index`.
- **Ledger / NAV** — `costCents` debits `contractor_expense`; NAV drops by the
  same amount (stage 09).
- **Exact source symbols** — `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`,
  `contractorQuotedRateCents`, `contractorPoolCrewDays`,
  `contractorBookedShare`, `reputationAdjustedContractorCapacityPct`,
  `contractorAllocationFactor`, `contractorAvailableCrewDays`,
  `contractorAdjustedRemainingPct`, `publishedRatePerAcreCents`.

## Notes

- The prompt's wording "quote `ceil(rateCents/10)` per acre" is interpreted as
  the code's `Math.ceil(rate / 10) * 10` cents-per-acre rounding; there is no
  separate `/10` unit conversion.
- The 0% `RangeError` exists in `contractorRate`; live read/booking paths guard
  `remainingCapacityPct > 0` first and return the result-code
  `CONTRACTOR_UNAVAILABLE` rather than throwing. Both rejects are specific and
  non-destructive.
- `contractorAdjustedRemainingPct` also multiplies by
  `(1 - npcBookedSharePct/100)` when an NPC arena is present; this is a capacity
  modifier, not a price modifier.
