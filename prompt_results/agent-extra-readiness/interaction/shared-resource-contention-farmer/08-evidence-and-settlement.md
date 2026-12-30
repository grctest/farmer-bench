# 08 — Evidence and settlement

**Question.** Does the fixed-seed probe show bookings bounded by the pool and penalties
consistent at settlement, or is exclusivity cosmetic?

## What works

- Night settlement is live and reachable from the public dispatcher: `advance_one_day` →
  `createLaborSystem` (`src/farmbench/engine/labor-system.ts:601`) →
  `runNightDomainPasses` (`:551`) → `settleDueContractorBookings`
  (`src/farmbench/engine/coop-system.ts:1208`). The same pass handles due field effects
  (`contractorBookingFieldEffect`), tiling installation, harvest maturity deferral, and
  forfeiture through `settleBookingForfeiture` (`coop-system.ts:808`).
- Seed-1 settlement probe (`probe-03`, days 1→4):
  - Booking `CONTRACTOR-till-0-F-001-3-2` (day 3, 4 crew-days, locked 103,600c) settled on
    the day-3 Night tick: notice `CONTRACTOR_BOOKING_SETTLED` with the exact locked cost,
    cash moved by the locked cost plus same-day farm costs, contractor standing rose by 2
    (`44 → 46`; the ×2 matches `CONTRACTOR_BOOKING_SETTLE_STANDING`), and the scheduled row
    was removed.
  - The weekly gate bounded the open bookings correctly while they were open:
    weeks 0–3 were tracked independently and a contended same-week request was refused
    (`probe-02`).
  - Penalties at cancellation were consistent across enterprises (25%/25%); the cash delta
    matched the sum of penalties exactly (stage 7).
- The fixed-seed evidence is deterministic and reproducible with the three committed probe
  scripts under `probes/` (seed `1` via `createRun` and the public dispatcher).

## What is broken or missing for an AI agent

1. **Weekly exclusivity is partly cosmetic because settlement re-opens the week.** The
   `probe-03` settlement shows week 0 booked falling `8 → 4` and available rising `7 → 9`
   the morning after the crew worked 4 crew-days, and a new day-5 booking for another 4
   crew-days succeeding in the same week. The scheduled item is filtered out at settlement
   (`coop-system.ts` filter in `settleBookingForfeiture` and the settled branch), and
   `bookedCrewDaysForWeek` (`hire-contractor.ts:119`) never reads a settled marker. The
   weekly pool is enforced against *open* bookings, not against *worked* crew-days.
2. **The committed 365-day reference artifact carries no contractor metrics.** The
   `docs/reference/scripted-year-baseline.json` seed-1 attempt holds only
   outcome/openingNAV/terminalNAV/profit/hash (`attempts[0]`). There is no pool drawdown,
   booking count, competition share, or settlement/penalty evidence at year scale, so a
   year-long contention claim can only be source-traced, not artifact-verified. This is
   recorded as a verification limitation, not a code defect.
3. **No public probe/regression pins the mid-week release.** The contract tests cover
   quote surface and cancellation parity (`tests/contractor-quote.test.ts`), but none assert
   that a settled booking continues to consume the week's pool. That is why this hole is
   invisible to the current test suite.

## How to fix

- Persist a settled crew-day marker for the service/week at the successful settlement
  branch (write `hire_contractor_crew:${year}:${week}:${service}` with the per-week share
  of the settled window) and have `bookedCrewDaysForWeek` count it. Cancellation/lapse
  must not write it.
- Add a dispatcher regression test with the same shape as `probe-03`: book day 3, advance
  to day 4, assert `bookedCrewDays` retains the worked crew-days and a same-week rebook is
  refused if the weekly pool is exhausted.
- If year-scale confidence is required, extend the reference artifact to include a
  contractor summary (pool/booked/available per service/week, bookings, cancellations,
  forfeited cents) and regenerate it in the reference run.
