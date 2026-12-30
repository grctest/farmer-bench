# 04 — Worst time to engage and lag consequences

## Scope

Even a 1-day lag can miss a same-day pay decision or a year-boundary close.
Verify `advanceConsultationNight` truly advances the clock, that a late request
cannot be backdated to day 0, and that no caller-supplied ready day bypasses
the single-night lag or a phase lock.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Clock can be advanced | `runTick` advances one phase and runs `advanceConsultationNight` only on the Night finance pass | source-verified | `src/farmbench/engine/tick.ts:83-128`; `src/farmbench/engine/finance-system.ts:135-182` |
| Resolve gate | `now < request.arrivalYearIndex*365 + request.arrivalDay` → unchanged | source-verified | `src/farmbench/engine/consultation.ts:640-647` |
| Year-boundary booking | `arrival.yearIndex > clock.yearIndex` → `VALIDATION_ERROR` with `arrivalYearIndex`/`arrivalDay`, before any ledger post | source-verified | `src/farmbench/engine/consultation.ts:509-525` |
| No backdating / caller ready day | handler passes `state.clock`; schema has no day/arrival field | source-verified | `src/farmbench/tools/registry/consultation.ts:82-155`, `:371-400` |
| Arrival not bypassable | `arrival*` are persisted at booking and read from the record only | source-verified | `src/farmbench/engine/consultation.ts:522-540` |
| Phase lock | both consultation tools declare `phase: 'M/A/E'`; `isToolAvailableInPhase` filters Night | source-verified | `src/farmbench/tools/registry/consultation.ts:66`, `:374`; `src/farmbench/tools/registry-types.ts:152` |
| Same-day pay decision misses | booking during day D cannot gate a day-D payroll call; it gates from day D+2 (with lag 1) | source-verified | see 03; `consultation.ts:644` |
| Late-post-close hazard | same-tick booking after `close_period` throws `TypeError` | source-verified | `src/farmbench/engine/ledger.ts:161-168`; `src/farmbench/tools/registry/finance-tax.ts:382-420` |
| Stale-advice consequence | `unionRepLabourBlock` → `ADVICE_EXPIRED` on `pay_payroll`; no pre-expiry warning | source-verified | `src/farmbench/engine/consultation.ts:1476-1496` |

## Worst-case scenarios (source-derived)

1. **Book too late for the year.** On day 365 a union request would arrive
   day 366 / next year → rejected before debit. The agent keeps its 5,000c but
   learns only a bare `VALIDATION_ERROR` (URN-05).
2. **Book too late for the payroll deadline.** A payroll bill due on day 7
   booked with a union consult on day 7 cannot be gated by it (reply usable
   day 9). If the agent waits for the reply it pays late and `payrollPenaltyNight`
   compounds a fine.
3. **Book well before, then wait.** A fresh union reply from phase 1 remains
   valid for 90 days from arrival; on day 91 `unionRepLabourBlock` returns
   `ADVICE_EXPIRED` and blocks payroll **until rebooked**. There is no
   pre-expiry warning; the first signal is the block. Because the same brief is
   deduped for the same 90-day window, the rebooking must use a different
   brief, otherwise `DUPLICATE_CONSULT`.
4. **Duplicate within the window.** Re-asking the same brief returns
   `DUPLICATE_CONSULT` without a debit (safe but unhelpful when the agent wants
   a re-roll).
5. **Same-tick close.** `close_period` followed by a booking in the same tick
   throws (URN-06).

## Complete trace

- **Exposed:** no day-shaped argument; the clock is the only authority.
- **Reachable:** any M/A/E call with cash ≥ 5,000; not in Night.
- **Executed:** `requestConsultation` computes `arrival` with `addInfoDays` and
  rejects a reply that would cross the year; the Night pass resolves only at or
  after arrival.
- **Effective:** once resolved, the reply gates `pay_payroll` until it becomes
  stale (90 days) or the agent buys a newer one.
- **Observable/recoverable:** pending/ready/expired alerts; `unionHold` on the
  payroll deadline names `manage_consultation`; expiry is only visible when it
  fires.
- **Settled:** fee at booking; refund/forfeit rules on cancel.

## Verdict

**Partially functional.** The clock, non-backdatability, horizon guard and
phase lock are correct and fail safe. The unguarded consequences are the
unwarned 90-day expiry that flips into a payroll block, and the one-day
effective offset from the published arrival day.

## Findings

- URN-04 (Medium): usable day is one later than `arrivalDay`.
- URN-05 (Low): horizon rejection reason is swallowed.
- URN-06 (Low): same-tick post after `close_period` throws.
