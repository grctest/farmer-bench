# Stage 3 — Context feed

`contractorContext` must accumulate prior bookings' drawdown and hand it to `bookContractor` on the live tool path.

## Intent (docs)

Prompt lens: "bookContractor is a pure function fed accumulated drawdown by contractorContext".

## Source-verified chain

- `tools/registry/machinery.ts#contractorContext:513-522` returns `{bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex), contractorScore: getCounterpartyReputation(state,'contractor').score}`.
- `bookedCrewDaysForWeek:495-510` sums `quantity` over `state.scheduled` items with `kind === 'contractor_booking'`, matching `productId === service` and crop year, grouped by `Math.floor((dueDay-1)/7) === weekIndex`. It is enterprise-agnostic, so bookings from any enterprise draw from the same pool (`:488-494` comment).
- Live feed sites: `contractorMarketView:546-549` (read), immediate booking at `:2475-2482`, foundation/term booking at `:2288` and `:2323`. `bookContractor` receives `...contractorContext(...)` and passes both values into `contractorAdjustedRemainingPct` (`contractor-capacity.ts:368, 424-437`).

## Verdict

**Functional for same-year bookings.** Drawdown is accumulated from persisted scheduled rows and flows into both quote and booking; the year filter is a gap for future-year bookings (F1).
