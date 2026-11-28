# Stage 8 — Evidence and settlement

Final verdict on shared crew-day bounds and penalties.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity`, `lat.md/scheduler.md#Capacity`, `lat.md/compliance-trade.md#Specialty contracts and identity preservation`.

## Evidence assembled

- **[source-verified]** live chains: `contractorPoolCrewDays`/`contractorWeekQuote` → `bookContractor:352-415` → `contractorContext:525-532` → `bookedCrewDaysForWeek:495-510`; `cancellationPenaltyCents` → `settleBookingForfeiture:501-535` → `cancel_contractor_booking:3118-3129`.
- **[runtime-probed]** seed-1 pool 23, 100% quote, overbooking refused, 25% penalty verified.
- No full dispatcher booking transcript (`bun` unavailable).

## Verdict

**Exclusivity is real within the current year; penalties are uniform at engine level.** Three residual findings: cross-year drawdown invisibility (F1), unaffordable cancellation skipping the standing hit (F2), and a duplicated 25% constant (F3).
