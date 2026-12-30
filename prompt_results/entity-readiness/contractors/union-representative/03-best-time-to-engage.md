# 03 — Best time to engage

## Scope

With the fastest 1-day lag, verify the reply lands in time for the hiring, pay
or working-condition decision; that freshness is enforced rather than assumed;
and that the agent can see the lag and the deadline.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Lag visible before booking | `manage_consultation status` publishes `lagDays: 1`; both tool descriptions state "1-day lag" | source-verified | `src/farmbench/tools/registry/consultation.ts:63-166`, `:371-387` |
| Arrival is deterministic | `arrival = addInfoDays({yearIndex, day}, 1)` at booking | source-verified | `src/farmbench/engine/consultation.ts:509`; `info-state.ts:325` |
| Reply day is visible | pending alert publishes `arrivalDay`, `arrivalYearIndex`, `deadlineDay`; `status` exposes arrival fields | source-verified | `src/farmbench/engine/consultation.ts:1605-1660`; `consultation.ts:258` |
| Reply actually usable on `arrivalDay` | **No** — resolved only in the Night tick of `arrivalDay`; first usable phase is `arrivalDay + 1` morning | source-verified | `src/farmbench/engine/finance-system.ts:182`; `src/farmbench/engine/tick.ts:83`; `src/farmbench/engine/clock.ts:112`; `consultation.ts:644` |
| Freshness enforced | `unionRepLabourAdvice` computes `stale = now >= expires` (arrival + 90 days); `unionRepLabourBlock` returns `ADVICE_EXPIRED` once stale | source-verified | `src/farmbench/engine/consultation.ts:1430-1474` |
| Pre-expiry warning | none; `consultationAlerts` emits pending/ready/expired only | source-verified | `src/farmbench/engine/consultation.ts:1605-1660` |
| Decision deadline to align against | `payrollDueDay` (default 7) and the payroll obligation; no wage or working-condition deadline exists | source-verified | `src/farmbench/engine/observe-alerts.ts:1135`; `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS` |
| Freshness across year boundary | records persist; `unionRepLabourAdvice` sorts by absolute arrival day and its `expires` may fall in the next crop year | source-verified | `src/farmbench/engine/consultation.ts:1430-1474` |
| Early advice becomes stale | after 90 days a union record blocks payroll until rebooked | source-verified | `src/farmbench/engine/consultation.ts:1476-1496` |

## Complete trace

- **Exposed:** `manage_consultation status` publishes `lagDays: 1` among the
  specialist profile; pending alerts publish the arrival day.
- **Reachable:** the agent can book in M/A/E of any day up to day 364.
- **Executed:** a booking on day D sets `arrivalDay = D+1`; the Night of day D
  does not resolve (`now < arrival`); the Night of day D+1 resolves.
- **Effective:** the reply gates `pay_payroll` as soon as it is resolved and
  fresh (≤ 90 days from arrival). No wage/condition decision reads it.
- **Observable:** the pending alert tells the agent the reply day; the ready
  alert appears only after the arrival night.
- **Settled:** fee posted at booking; 5,000c.
- **Timing nuance:** the published `arrivalDay` is the date the reply is
  resolved on, not the date it is first actionable. The next actionable phase
  is the following morning (URN-04).

### Example (source-derived)

Booking morning day 5 with the 1-day lag:
- reward = arrival day 6
- night tick of day 5 (`completedClock.day = 5`) → pending
- day 6 all three phases → pending
- night tick of day 6 → resolved, state rolls to day 7 morning
- day 7 morning observation → ready

So the practical lead time from a morning booking to usable advice is two
calendar days, not one. If the target is a day-8 payroll payment, booking on
day 5 or earlier is safe; booking on day 7 to inform day 8 is not.

## Verdict

**Partially functional.** The lag is published and the reply date is
deterministic and visible, and freshness is genuinely enforced, but the "fastest
1-day reply" is not usable until a day later than its own published arrival day,
so an agent planning around "1 day" can be one day late for a payroll decision.

## Findings

- URN-04 (Medium): published arrival day is one day earlier than the usable day.
- URN-02 (Medium): the advice still has no wage/condition effect to be "in
  time" for; only the payroll gate consumes it.
