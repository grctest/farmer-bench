# Findings and fixes - owner hours and ancillary income

**Verdict: READY-WITH-GAPS.** Caps and settlement are live and honest; the
owner-hour gate has a bypass and two disagreeing authorities.
Evidence: source-verified unless marked. Runtime-probed: none.

## High

### F1 - Omitted `ownerHours` bypasses the 12-hour conflict check

- Evidence: `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`
  handler): `ownerHours` defaults to `units + offFarmHours` (finance.ts:2889)
  but the guard runs only `if (input.ownerHours !== undefined || offFarmHours >
  0)` (finance.ts:2890-2891); `ownerHourConflict` is
  `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`
  (ancillary-income.ts:83-90).
- Impact: a custom-work call with many units and no `ownerHours` argument
  settles without the owner-hour bound.
- Positive regression scenario: `record_ancillary_income` for a posted offer
  with `units: 20`, no `ownerHours` -> must return `CAPACITY_EXCEEDED` and post
  nothing.
- Negative regression scenario: same call with `units: 3` -> `OK`, posting the
  capped amount; and a wage-only call with `offFarmHours: 13` ->
  `CAPACITY_EXCEEDED`.

## Medium

### F2 - Two owner-hour authorities: local 12 vs catalog band

- Evidence: `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (finance.ts:172) versus
  `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` from the labour catalog
  (labor.ts:514-517), and `ownerHoursForState` (capacity.ts:549-567).
- Impact: a catalog change silently desynchronizes the ancillary limit from the
  published owner band; used hours are not subtracted.
- Positive regression scenario: with `wellbeing.workedHoursToday = 11`, an
  ancillary call for 8 hours must be rejected (remaining <= 1).
- Negative regression scenario: fresh day, 8-hour call -> accepted.

### F3 - Ancillary hours never reach owner workload

- Evidence: the handler writes only `extendedSystems.ancillary`
  (finance.ts:3180-3189); `advanceOwnerWellbeing`/`workedHoursToday`
  (`src/farmbench/engine/wellbeing-system.ts`) is untouched.
- Impact: off-farm hours are free from fatigue, unlike chores, so the owner-hours
  constraint is one-sided.
- Positive regression scenario: after a 10-hour wage call,
  `get_owner_status` must show increased used hours/fatigue.
- Negative regression scenario: a call at the cap with no posting (stage 5)
  must not increase hours twice.

### F4 - Wage income booked to `custom_work`

- Evidence: ledger credit `custom_work` regardless of `wageOnly`
  (finance.ts:3120-3127).
- Positive regression scenario: wage-only call -> `custom_work` balance
  unchanged, wage account credited.
- Negative regression scenario: custom-work call -> `custom_work` credited.

## Low

### F5 - Dead/unreachable night cap

- Evidence: tool phase `M/A/E` (finance.ts:2751) and night->evening mapping
  (finance.ts:2983-2985) make `PHASE_CAP_CENTS.night` (ancillary-income.ts:21)
  unreachable.
- Positive regression scenario: a night invocation is `PHASE_NOT_ALLOWED`.
- Negative regression scenario: evening invocation uses 4,500.

### F6 - Zero-headroom call returns OK with no posting

- Evidence: finance.ts:3044-3065.
- Positive regression scenario: at season cap, the call reports
  `dominanceBlocked: true` and a distinct non-OK informational code.
- Negative regression scenario: partial headroom posts `recordedCents > 0`.

## Verified working (not findings)

- Phase and season caps truncate and report headroom (finance.ts:3001-3013,
  3204-3220).
- Dominance guard is live and notice-emitting (finance.ts:2989, 3153-3170).
- Custom work needs completed machine-bound harvest evidence
  (finance.ts:2869-2885).
- A cap is not a rejection, so it cannot accrue a three-strike lock
  (`code: 'OK'`, finance.ts:3201-3204).
