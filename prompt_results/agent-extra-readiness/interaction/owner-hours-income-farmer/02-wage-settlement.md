# Stage 2 - Wage settlement

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Wage-only work requires no offer: `wageOnly = offerId === null &&
  offFarmHours > 0 && wageCentsPerHour > 0` (finance.ts:2762-2764), and the
  wage is `src/farmbench/engine/ancillary-income.ts#offFarmWageCents`
  (ancillary-income.ts:93-100) folded into `ancillaryIncomeCents`
  (ancillary-income.ts:50-64).
- The accepted amount is posted exactly once through a once-key:
  `postingOnceKey` is the completion key (or the late-settlement key),
  `hasLedgerOnceKey` rejects a replay (finance.ts:2963-2975), and
  `postLedgerEntry` writes cash/custom_work (finance.ts:3139-3145).
- `finance.cashCents` is re-derived from the posted ledger with
  `accountBalanceCents` (finance.ts:3146-3152), so the cash invariant holds.

## What is broken or missing

- Wage income is credited to the `custom_work` account even when no custom work
  occurred (finance.ts:3120-3127), so the ledger cannot separate off-farm wages
  from custom-work revenue.
- `offFarmHours` is never added to owner workload
  (`extendedSystems.wellbeing.workedHoursToday`), so recording wages does not
  tire the owner.

## Fix

- Credit a distinct account (for example `other_income` or a `wages` account) for
  wage-only calls, and record the worked hours on the wellbeing seam through the
  same owner-hours authority used by chores.
