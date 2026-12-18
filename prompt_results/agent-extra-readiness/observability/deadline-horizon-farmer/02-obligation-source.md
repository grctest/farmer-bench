# Stage 2 - Obligation source

**Verdict:** WORKS-WITH-GAPS

**Question:** trace `upcomingObligationItems` to see which obligations it returns
inside its window.

## What works

`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
(`obligations-night.ts:66-315`) is a pure read. It clamps the horizon to 1..365
(line 70), computes the absolute window `[start, start+horizon]` (71-72), and admits
an item only when the amount is a positive safe integer and the due day is inside
the window (74-98). Past-due items are retained only while they are still flagged
overdue (86-88); a settled past installment is dropped. That part is correct, and
it is what makes the wall clear after settlement.

Sources inside the window:

| Source | Lines | Notes |
|---|---|---|
| Unpaid wages / payroll deadline | 99-125 | uses persisted `payrollDueYearIndex/Day` |
| Scheduled items of `contractor_booking`, `lease_payment`, `coop_capital_call`, crop share | 52-57, 126-138 | closed local set |
| Defaulted co-op call payable markers | 139-153 | always overdue |
| Recorded `state.obligations` | 154-169 | **no producer in this repo** |
| Term-loan balances | 170-182 | |
| Crop-insurance premiums (farmer-paid share) | 183-194 | dropped once the due day passes |
| Non-crop renewal premiums | 195-218 | |
| Lease rent, both installments, this year and next | 219-253 | |
| Property-tax installments 1 and 2 | 254-283 | derived from `finance` fields |
| Mandatory payment failure | 284-295 | always overdue |

Items are sorted by absolute due day then kind then id (296-302); totals and
`overdueCents` are reduced from the same list (303-315).

## What is broken or missing

- **`state.obligations` has no writer.** It is declared at
  `src/farmbench/engine/state/types.ts:391`, initialized empty at
  `src/farmbench/engine/scenario.ts:792`, and never appended or replaced anywhere in
  `src/`. Only readers exist (`obligations-night.ts:154-169`,
  `observe-alerts.ts:346-361`, `scoring.ts:1555`, `invariants.ts:1391`). The branch is
  dead on every run created in this repository.
- **The two readers resolve its year in opposite directions.** The wall treats a
  due day earlier than today as next year (`dueDay >= day ? current : current+1`,
  lines 155-158), so it is never overdue. `src/farmbench/engine/observe-alerts.ts#obligationDeadline`
  (`observe-alerts.ts:346-361`) always uses the current year and computes
  `daysUntil = dueDay - day`, so on day 363 an obligation due day 2 reports `-361`
  and falls out of the 3-day deadline filter while the wall shows it two days ahead.
- **Scheduled payables are a closed four-kind set.** Machinery leases, contractor
  bookings, co-op calls and crop share are covered, but any other scheduled payable
  kind is invisible to the wall by construction (`obligations-night.ts:52-57`).
- **Insurance premiums silently vanish after their due day.** Lines 183-194 skip
  once `clock.day > premiumDueDay`, even if the policy was never billed (for
  example a coverage-year mismatch or an already-stamped `premiumBilledYearIndex`);
  there is no overdue branch for a premium.
- **Duplicate authorities.** The lease installment days are re-declared locally as
  `LEASE_RENT_DAYS = [1, 215]` (`obligations-night.ts:59`) instead of importing
  `LEASE_INSTALLMENT_DAYS` (`lease-engine.ts:41`), and the co-op payable prefixes
  are re-declared (`obligations-night.ts:61-62`) instead of importing
  `COOP_CALL_PAYABLE_PREFIX`/`_CENTS_PREFIX` (`coop-system.ts:195-198`). A change in
  either engine constant would silently desynchronize the wall.

## Fix

- Add `dueYearIndex` to `ObligationState` and one shared due-ordinal resolver, or
  remove the dead field and its readers.
- Import `LEASE_INSTALLMENT_DAYS` and the co-op prefixes instead of copying them.
- Keep a past-due premium row until it is billed or explicitly waived, and give
  `insuranceBillingNight` a shortfall path instead of an unconditional cash credit.
- Publish the scheduled-payable kind set from one constant both the wall and the
  settlement use.

## Evidence chain

`upcomingObligationItems` -> `Observation.cashFlow`
(`src/farmbench/engine/observe-views.ts:5285-5310`), `get_upcoming_obligations`
(`finance.ts:1177`), `project_cash_flow` (`finance.ts:1237`), farm plan variance
(`farm-plan.ts:187`), and the named lease-rent rows (`observe-alerts.ts:819-830`).
