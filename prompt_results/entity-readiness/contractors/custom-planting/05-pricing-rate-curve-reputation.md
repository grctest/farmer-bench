# Stage 5 - Pricing, rate curves and reputation

**Gate:** `contractorRate`/`contractorQuotedRateCents` implement `3200 × (1 + 1.5 × bookedShare²)` capped at `CONTRACTOR_RATE_CEILING_MULTIPLE` 2.5× (8,000 c/acre), with the quote rounded up to whole ten-cent steps and offered rate ≥ quote; `reputationAdjustedContractorCapacityPct` applies `0.8 + score/250` to capacity only, standing read from persisted state; price cannot buy capacity and overpaying cannot mint cash.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 5.1 | The rate curve is `base × (1 + 1.5 × booked²)` | `const booked = 1 - remainingCapacityPct/100; const rate = baseCents * (1 + 1.5 * booked ** 2)` (`src/farmbench/engine/commercial-helpers.ts:16-29`) | source-verified |
| 5.2 | The ceiling is 2.5× base and for plant equals 8,000 c/acre | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (`commercial-helpers.ts:13`); `BASE_RATE_CENTS.plant = 3200` (`contractor-capacity.ts:80-90`) → 8,000 | source-verified (arithmetic) |
| 5.3 | The quote rounds up to whole ten-cent steps | `Math.min(base*2.5, Math.ceil(rate/10)*10)` (`commercial-helpers.ts:25-28`); `contractorQuotedRateCents` delegates (`contractor-capacity.ts:213-218`) | source-verified |
| 5.4 | Offered rate must be at or above the quote | Booking branch `hire-contractor.ts:584-601`; immediate branch 755-771; both compare against the state-derived quote, not the offer | source-verified |
| 5.5 | Overpaying cannot mint cash or capacity | The locked cost is `Math.round(ratePerAcre * acres)` from the quote (`hire-contractor.ts:602-613`); a higher offer is echoed in `ignoredArgs` (605-612, 772-776); `bookContractor` never reads the offer (`contractor-capacity.ts:363-436`) | source-verified |
| 5.6 | The standing multiplier is exactly `0.8 + score/250` | `contractorAllocationFactor` clamps score to 0..100 and returns `0.8 + score/250` (`contractor-capacity.ts:522-527`) | source-verified |
| 5.7 | 0/50/100 maps to 0.8/1.0/1.2 | `0.8+0/250=0.8`; `0.8+50/250=1.0`; `0.8+100/250=1.2` (`contractor-capacity.ts:535-547`) | source-verified (arithmetic) |
| 5.8 | The multiplier is capped by physically free crew-days at booking | `contractorAvailableCrewDays` returns `min(floor(adjusted/100*pool), floor(physicalFree/100*pool))` (`contractor-capacity.ts:464-477`), used by `bookContractor` (390-401) | source-verified |
| 5.9 | Standing is read from persisted state | `getCounterpartyReputation(state, 'contractor')` (`src/farmbench/engine/reputation.ts:136-147`); persisted graph bounded 0..100 by `assertReputation` (`src/farmbench/engine/state/invariants-community.ts:199-229`); neutral default 50 (`reputation.ts:65, 123-133`) | source-verified |
| 5.10 | Standing reaches price only through the capacity curve | The quote is `contractorQuotedRateCents(base, adjustedRemainingPct)` where `adjustedRemainingPct` includes the standing factor (`machinery.ts:428-439, 463-471`; `foundation.ts:950-961`; `hire-contractor.ts:746-751`); there is no separate price multiplier | source-verified (design consequence, not a second multiplier) |
| 5.11 | `contractorWeekQuote` publishes the uncontextual rate | `quotedRateCents = contractorQuotedRateCents(baseRateCents, remainingCapacityPct)` with seeded booked share only, no farm drawdown/standing (`contractor-capacity.ts:323-356`) - the booking-row readout uses this raw value (stage 11, CP-07) | source-verified |

## Full trace

- **Public tool / action / schema:** rate surface through `get_machinery_status`, `get_contractor_market`, `get_shared_market`; the charge through `hire_contractor` and Night settlement.
- **Registration / availability predicate:** `machineryToolEntries`.
- **Handler:** `publishedRatePerAcreCents` (`machinery.ts:428-439`); `hireContractorToolEntry.invoke` (`hire-contractor.ts:539-612, 748-776`).
- **Engine mutation:** none at quote time; the booking stores the locked rate.
- **Scheduler / Night caller:** `settleDueContractorBookings` posts the locked cost (`coop-system.ts:1414-1434`).
- **Persisted state / invariants:** `ratePerAcreCents` on `scheduled`; contractor reputation in `state.reputation.counterparties`.
- **Observation / alert:** quote rows with `quotedRateCents`, `index`, `availableCrewDays`; `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`observe-views.ts:5809-5811`).
- **Ledger / NAV settlement:** `contractor_expense` debit / `cash` credit at the locked rate × acres (stage 9).
- **Exact source symbols:** `CONTRACTOR_RATE_CEILING_MULTIPLE`, `contractorRate`, `contractorQuotedRateCents`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `contractorAvailableCrewDays`, `getCounterpartyReputation`.
- **Evidence class:** source-verified.

## Assessment

**Pass (with caveats).** The curve, ceiling, rounding, offer floor and `0.8 + score/250` factor are exactly as specified, and the booking gate caps the reputation-adjusted capacity at the physically free pool, so neither cash nor standing can create crews. Two caveats are recorded elsewhere: the readout's `availableCrewDays`/`nextAvailableWeek` do not apply that same physical cap (CP-06), and the raw `contractorWeekQuote` rate used on the booking row omits the farm context (CP-07).
