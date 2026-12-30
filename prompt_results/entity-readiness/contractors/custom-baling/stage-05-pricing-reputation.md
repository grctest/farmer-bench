# Stage 05 — Pricing, rate curves and reputation

**Stage verdict:** Partial (source-verified). The 1400¢ base, quadratic
booked-share curve, 2.5× ceiling, whole-dime rounding and 0.8–1.2 reputation
factor are implemented; the published market quote and the booked rate use
different capacity bases (CB-AUD-01).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/commercial-helpers.ts#contractorRate`, `#CONTRACTOR_RATE_CEILING_MULTIPLE` (`2.5`); `src/farmbench/engine/contractor-capacity.ts#contractorQuotedRateCents`, `#contractorAllocationFactor`, `#reputationAdjustedContractorCapacityPct`. | source-verified |
| Reachable | `get_machinery_status`/`get_contractor_market` expose `quotedRateCents` and `remainingCapacityPct`; `hire_contractor` accepts `rateCentsPerAcre` and checks it against the quote. | source-verified |
| Executed | `bookContractor` computes `rateCents = contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)`; `contractorWeekQuote` computes `quotedRateCents` the same way; `contractorMarketView` recomputes it from `adjusted`. | source-verified |
| Effective | Rate curve: `base × (1 + 1.5 × booked²)`, where `booked = 1 − remainingPct/100`; rounded up to the next 10¢; capped at `base × 2.5` (baling ceiling `3500¢/acre`). | source-verified (source arithmetic) |
| Observable | `hire_contractor` returns `quotedRatePerAcre`, `ratePerAcre`, `lockedCostCents`; a below-quote offer returns `VALIDATION_ERROR` with `quotedRatePerAcre`; a above-quote offer returns `ignoredArgs`. | source-verified |
| Recoverable | 0% capacity never reaches `contractorRate` through the tool path; when called directly it throws `RangeError('CONTRACTOR_UNAVAILABLE')`. The booking path returns the structured `CONTRACTOR_UNAVAILABLE` result first. | source-verified |
| Settled | The charged basis is the locked quote, never the caller offer; the scheduled item persists `ratePerAcreCents` and `amountCents`. | source-verified |

## Formula checks (source arithmetic)

Baling base = `1400`; `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` → ceiling
`3500`.

| Remaining capacity | Booked share | Unrounded rate | Rounded/published |
|---|---|---|---|
| 100% | 0 | `1400` | `1400` |
| 50% | 0.5 | `1400 × 1.375 = 1925` | `1930` |
| 10% | 0.9 | `1400 × 2.215 = 3101` | `3110` |
| 0.1% | 0.999 | `1400 × 2.497 = 3495.8` | `3500` (cap) |
| 0% | 1 | throws | `0` in quote surfaces; booking → `CONTRACTOR_UNAVAILABLE` |

Rounded values use `Math.ceil(rate / 10) * 10`.

## Reputation math

- `contractorAllocationFactor(score) = 0.8 + clamp(score,0,100)/250`:
  `0 → 0.8`, `50 → 1.0`, `100 → 1.2`.
- `reputationAdjustedContractorCapacityPct(remainingPct, score) =
  clamp(round(remainingPct × factor × 100)/100, 0, 100)`.
- Standing is read from persisted state in
  `hire-contractor.ts#contractorContext` via
  `getCounterpartyReputation(state, 'contractor').score`; default is 50
  (`DEFAULT_REPUTATION_SCORE`).
- `contractorAvailableCrewDays` clamps the reputation-adjusted share to the
  physically free crew-days
  (`contractorRemainingCapacityPct(pool, seededBooked + farmBooked)`).

## Defect: two pricing bases

- `contractorMarketView` (machinery.ts) and `sharedMarketReport` (foundation.ts)
  publish `quotedRateCents` from **adjusted** remaining capacity (standing,
  own bookings and NPC share).
- `bookContractor` (contractor-capacity.ts) prices from the **seeded** quote
  (`quote.remainingCapacityPct`), so standing and own drawdown do not affect
  the charged rate.
- Consequences:
  - With standing 100 (factor 1.2), the published quote is lower than the
    charge; an agent offering the published quote receives `VALIDATION_ERROR`
    even though it followed the advertised price.
  - With distrusted standing or prior same-week bookings, the published quote
    is higher than the charge and `ignoredArgs` appears for an offer that was
    never above the published quote.
- This also violates the stated rule that reputation is a capacity/priority
  signal only, not a price multiplier for this service.

## Findings escalated

- CB-AUD-01 (Medium): unify the pricing basis and keep standing out of price.
- CB-AUD-02 (Medium): NPC share also feeds the capacity side but not
  `bookContractor`'s capacity gate.
