# Stage 10 — Standing and reputation consequences

Evidence class for this stage: **source-verified** only.

## Verdict

**Partially functional.** The +2/−3 deltas, the `0.8 + score/250` capacity factor, persisted score and its surfacing are all real. One readout drift lets a booking be repriced against year-0 capacity (F-03).

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| +2 on honour | immediate path `adjustReputation(..., 2, 'contractor job honoured')` (`hire-contractor.ts:1484-1504`); booked settlement `CONTRACTOR_BOOKING_SETTLE_STANDING` = 2 (`contractor-terms.ts:11`, `coop-system.ts:1565-1573`) | source-verified |
| −3 on cancel/lapse | `CONTRACTOR_BOOKING_CANCEL_STANDING` = −3 (`contractor-terms.ts:14`) used by `settleBookingForfeiture` (`coop-system.ts:820-867`) | source-verified |
| Next booking reads updated score | `contractorContext` re-reads `getCounterpartyReputation(state, 'contractor').score` on every call (`hire-contractor.ts:168-190`); `bookContractor` receives it via spread `contractorContext(...)` | source-verified |
| Factor mapping 0/50/100 → 0.8/1.0/1.2 | `contractorAllocationFactor` (`contractor-capacity.ts:561-566`) | source-verified |
| Factor applied to capacity only | `reputationAdjustedContractorCapacityPct` scales remaining pct (`:574-586`); `contractorAvailableCrewDays` caps at physical free days (`:504-517`); rate uses raw quote (`bookContractor` `:426-432`) | source-verified |
| Score persisted | `adjustReputation` writes `state.reputation.counterparties[counterpartyId]` with score, last reason and day/year (`reputation.ts:196-247`); seeded neutral 50 via `DEFAULT_REPUTATION_SCORE` (`:62`) | source-verified |
| Surfaced in observation/status | observation `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`observe-views.ts:8106-8109`, `8516`); `get_contractor_market` returns `contractorScore` (`machinery.ts:2104`); observation `contractor.bookings[].standingOnSettle/standingOnCancel` (`observe-views.ts:8187-8190`) | source-verified |
| Trusted band uses shared constant | `REPUTATION_TRUSTED_MIN_SCORE = 85` (`reputation.ts:91-93`) feeds `reputationBand` (`:96-103`); observation publishes `contractorBand` from it | source-verified |
| Booking readout uses current-year quote | **No** — `contractorWeekQuote(options.seed ?? 'farmbench', service, weekIndex)` omits `yearIndex` (`observe-views.ts:8124-8129`) and the yearly booking filter in the strip ignores `dueYearIndex`, so a cross-year booking is shown with a year-0 quote and deducted from this year's strip (F-03) | source-verified (gap) |

## Trace

- `adjustReputation` ← `hire_contractor` (immediate), `settleDueContractorBookings` (honour), `settleBookingForfeiture` (cancel/lapse).
- Factor read in `contractorAdjustedRemainingPct` (`contractor-capacity.ts:481-498`) and `contractorAvailableCrewDays` (`:504-517`).
- Observed in `buildObservation` (`observe.ts:4677`, `5616`, `6490`) and `get_contractor_market`.

## Notes

- Reputation is a priority/allocation signal, not a price signal: the rate is computed from the unadjusted market remaining pct. This matches the prompt intent ("standing ... capacity only").
- Standing does not enter NAV (`reputation.ts` header comment: "Nothing here is valued into NAV").
