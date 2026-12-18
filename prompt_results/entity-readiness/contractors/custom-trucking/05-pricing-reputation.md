# Stage 5 — Pricing, rate curves and reputation

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: do `contractorRate`/`contractorQuotedRateCents` implement 900 × (1 + 1.5 × bookedShare²) capped at 2.5× (2,250c), does an accepted offer have to meet the quote, and does the 0.8 + score/250 standing factor apply to capacity only, read from persisted state, so overpaying cannot buy capacity or mint cash?

**Stage result: Partial.** The curve, ceiling, quote rounding and the offer floor are exact, and overpaying cannot create capacity or cash. The standing factor is applied to the capacity number that prices the rate, so standing changes the charge, not only the capacity (TRK-M4); the market view also misreports booked crew-days (TRK-M6), and the two-argument penalty helper uses a different basis from live cancellation (TRK-L4).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Rate is `base × (1 + 1.5 × booked²)` | source-verified | `commercial-helpers.ts#contractorRate` (lines 23-24) | Pass |
| Rate is capped at 2.5× base = 2,250c for trucking | source-verified | (lines 25-28); `#CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` (line 13) | Pass |
| Quote rounding is to whole 10 cents | source-verified | (line 27): `Math.ceil(rate / 10) * 10` | Pass |
| `contractorQuotedRateCents` uses the same curve | source-verified | `contractor-capacity.ts#contractorQuotedRateCents` (lines 212-218) | Pass |
| A week quote reports a rate (0 only at 0% remaining) | source-verified | `#contractorWeekQuote` (lines 350-353) | Pass |
| An offered rate below the quote is rejected | source-verified | `hire-contractor.ts` (lines 539-601, 752-771) | Pass |
| An offered rate above the quote is ignored, not charged | source-verified | (lines 602-612, 772-776) | Pass |
| Overpaying cannot create capacity | source-verified | `bookContractor` ignores `offeredRateCents` (lines 363-436) | Pass |
| Overpaying cannot mint cash | source-verified | `costCents = round(ratePerAcre × acres)` from the engine quote (line 777); one balanced posting (1211-1223) | Pass |
| Standing factor is exactly `0.8 + score/250` | source-verified | `contractor-capacity.ts#contractorAllocationFactor` (lines 521-527) | Pass |
| 0/50/100 maps to 0.8/1.0/1.2 (clamped at 100% capacity) | source-verified | `#reputationAdjustedContractorCapacityPct` (lines 535-547): at score 0 → 0.8×, 50 → 1.0×, 100 → 1.2× clamped to 100 | Pass |
| Standing is read from persisted state | source-verified | `hire-contractor.ts#contractorContext` (lines 143-153) reads `getCounterpartyReputation(state,'contractor')`; `reputation.ts#createReputationState` pre-seeds the counterparty (lines 517-526) | Pass |
| Standing applies to capacity only, not to the rate | source-verified | `bookContractor` prices from the adjusted remaining (lines 390-405); the market view prices from the adjusted figure (machinery.ts 467-471, 428-439) | Fail (TRK-M4) |
| The published booked share is the real booked share | source-verified | `machinery.ts#contractorMarketView` (lines 479-482) derives it from adjusted remaining | Fail (TRK-M6) |
| The two-argument penalty helper prices a real booking | source-verified | `contractor-capacity.ts#cancellationPenaltyCents(rate, crewDays)` (lines 480-491) vs `#cancellationPenaltyFromCostCents` (496-500) | Partial (TRK-L4) |

## Full trace

- **Public tool/action and schema.** `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `hire_contractor`; `rateCentsPerAcre`/`rate` is the only rate input.
- **Registration and availability predicate.** As stage 4.
- **Handler.** `bookContractor`; `hireContractorToolEntry` rate checks; `contractorMarketView`.
- **Engine mutation.** A booking records `ratePerAcreCents` and `amountCents`; pricing is pure.
- **Scheduler/Night caller.** Settlement charges the locked amount; no repricing at Night.
- **Persisted state and invariants.** `state.reputation.counterparties.contractor.score` is persisted; the booking stores the locked rate.
- **Observation/alert.** `contractorScore`, `contractorBand`, `contractorAllocationFactor` published in `buildObservationTail` (observe-views.ts 5809-5811); `contractorScore` also in `get_contractor_market` (machinery.ts 1974-1975).
- **Ledger/NAV settlement.** The rate × acres debit at settlement; +2/−3 standing.
- **Exact source symbols.** `contractorRate`, `CONTRACTOR_RATE_CEILING_MULTIPLE`, `contractorQuotedRateCents`, `contractorWeekQuote`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `contractorAdjustedRemainingPct`, `contractorContext`, `cancellationPenaltyCents`, `cancellationPenaltyFromCostCents`.
- **Evidence class.** source-verified. Worked numbers: at raw remaining 10%, score 0 gives booked 92% → 900 × (1 + 1.5 × 0.92²) = 2,042.6 → 2,050c; score 100 gives booked 88% → 900 × (1 + 1.5 × 0.88²) = 1,945.4 → 1,950c. The exact raw remaining for the recorded seed is seed-derived and was not re-probed.

## Stage findings

- **TRK-M4 (Medium)** — standing leaks into the rate through the adjusted remaining figure.
- **TRK-M6 (Medium)** — `bookedCrewDays` re-derived from adjusted remaining.
- **TRK-L4 (Low)** — `cancellationPenaltyCents(rate, crewDays)` is not the 25%-of-locked-cost basis the live cancel uses.
- **TRK-L6 (Low)** — `contractorRate` throws at 0% remaining.
- **TRK-L10 (Low)** — `index` is adjusted in one view and raw in others.

## Stage verdict

The published curve and the anti-caller-price rules are exactly right. The capacity-only scope of standing is not: the same number both scales availability and discounts the rate. That is an economic distortion, not a money mint, because the rate still comes from the engine and the capacity is capped at the physical pool.
