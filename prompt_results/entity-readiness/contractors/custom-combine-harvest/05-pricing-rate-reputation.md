# Stage 5 - Pricing, rate curves and reputation

**Gate (Effective):** `contractorRate`/`contractorQuotedRateCents` implement `3500 * (1 + 1.5*bookedShare^2)` capped at 2.5x (8,750c/acre); the per-acre quote is dime-ceiled; the offered rate must be at or above the quote; `reputationAdjustedContractorCapacityPct` applies `0.8 + score/250` to capacity, not to price; both parties' standing come from persisted state.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Rate curve | `contractorRate(base, remaining)` = `min(base*2.5, ceil(base*(1+1.5*(1-remaining/100)^2)/10)*10)` (`src/farmbench/engine/commercial-helpers.ts:16-29`) | source-verified |
| Base and ceiling for combines | 3,500c/acre (`contractor-capacity.ts:81`), ceiling multiple 2.5 (`commercial-helpers.ts:13`) = 8,750c/acre | source-verified |
| Dime ceiling | `Math.ceil(rate / 10) * 10` - the quote is rounded up to whole dimes of cents; the prompt's `ceil(rateCents/10)` is the dime count, not the cent value | source-verified |
| Quote helper | `contractorQuotedRateCents` delegates to `contractorRate` (`contractor-capacity.ts:213-218`) | source-verified |
| Offered rate floor | Immediate: below quote is `VALIDATION_ERROR`; above quote is echoed in `ignoredArgs` and the quote is charged (`hire-contractor.ts:748-776`). Booked: same at `:584-612` | source-verified |
| Standing factor | `contractorAllocationFactor(score) = 0.8 + clamp(score)/250` -> 0.8 / 1.0 / 1.2 at 0 / 50 / 100 (`contractor-capacity.ts:522-527`) | source-verified |
| Factor applied to capacity | `reputationAdjustedContractorCapacityPct = remaining * factor`, clamped 0..100 (`contractor-capacity.ts:535-547`) | source-verified |
| **Factor also applied to price** | `bookContractor` computes `remainingCapacityPct` through `contractorAdjustedRemainingPct` (which multiplies by the standing factor) and prices `contractorQuotedRateCents(base, remainingCapacityPct)` from it (`contractor-capacity.ts:389-405`); capacity is then separately capped by `contractorAvailableCrewDays` (`:464-477`) | source-verified |
| Standing from persisted state | `getCounterpartyReputation(state,'contractor').score` (`hire-contractor.ts:144-153`); no caller-supplied score is read | source-verified |
| **Advisory rate ignores standing and bookings** | `get_contractor_rate` prices `contractorWeekQuote(...).quotedRateCents` with no `contractorContext` (`src/farmbench/tools/registry/markets.ts:295-355`) | source-verified |
| **Observation booking quote ignores standing and bookings** | `quotedRatePerAcre` reads `contractorWeekQuote(...).quotedRateCents` while `remainingCapacityPct` beside it is adjusted (`observe-views.ts:5454-5495`) | source-verified |
| Zero-capacity quote | `contractorWeekQuote` publishes `quotedRateCents: 0` when remaining is 0 instead of an unavailable marker (`contractor-capacity.ts:343-355`) | source-verified |

## Trace

- **Tool/schema:** `hire_contractor`, `get_contractor_rate`, `get_machinery_status`, `get_contractor_market`, `get_shared_market`.
- **Registration/availability predicate:** as stage 1.
- **Handler:** `bookContractor`, `contractorRate`, `contractorAdjustedRemainingPct`, `contractorAvailableCrewDays`.
- **Engine mutation:** none (pure pricing); the locked rate is persisted on the booking.
- **Scheduler/Night caller:** none; settlement reuses `item.amountCents`.
- **Persisted state/invariants:** `contractorScore` in `reputation.counterparties`; `ratePerAcreCents` and `amountCents` on the booking.
- **Observation:** quotes and booking rows; `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`observe-views.ts:5809-5811`).
- **Ledger/NAV settlement:** the locked cost at settlement; the standing factor does not post cash directly.
- **Exact source symbols:** `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `contractorQuotedRateCents`, `reputationAdjustedContractorCapacityPct`, `contractorAllocationFactor`, `contractorAdjustedRemainingPct`.
- **Evidence class:** source-verified.

## Assessment

Partial. The curve, the ceiling, the quote floor and the 0.8-1.2 standing band are implemented as published. The defect is the binding between standing and price: the same factor that raises allocatable crew-days is fed into the rate curve before the physical cap is applied, so a trusted farm pays a lower per-acre rate for the same physical scarcity (CCH-H5) - the opposite of the documented "priority signal, never headcount/price" contract. Two read surfaces also quote a different rate than the booking gate charges: `get_contractor_rate` (CCH-M3) and the observation booking row (CCH-M2). A 0% week is published as a 0-cent rate rather than "unavailable" (CCH-L2).
