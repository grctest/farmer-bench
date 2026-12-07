# Findings and fixes

Ranked by severity. Counts: Critical 0, High 0, Medium 2, Low 2.
Evidence classes: source-verified unless stated. Runtime: not re-probed.

---

## F04-1: Owner-hour check can be skipped for custom work (Medium)

- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/finance.ts#record_ancillary_income`
  (lines 2540-2552)
- Why: the guard is
  `(input['ownerHours'] !== undefined || offFarmHours > 0) && ownerHourConflict(ownerHours, ownerHoursAvailable)`.
  For a custom-work call (`offerId` set, `wageOnly` false), `offFarmHours` is 0
  by default and `ownerHours` defaults to `units + offFarmHours`. A caller that
  omits both therefore bypasses the 12-hour check even when `units` is far above
  12. The sibling `accept_custom_job` path computes `customJobOwnerHours`
  unconditionally, so the two custom-work paths disagree.
- Exact fix: always evaluate the conflict when there is any ancillary work:
  `if ((units > 0 || offFarmHours > 0 || input['ownerHours'] !== undefined) && ownerHourConflict(ownerHours, ownerHoursAvailable))`.
- Positive regression: a custom-work settlement with `units: 20`, no
  `ownerHours`, no `offFarmHours` returns `CAPACITY_EXCEEDED` and posts nothing.
- Negative regression: `units: 4` with no explicit hours still settles.

---

## F04-2: Owner-hour allowance ignores today's workload and is not written back (Medium)

- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/finance.ts` (line 157,
  lines 2540-2552), `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`,
  `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`
- Why: `OWNER_ANCILLARY_HOURS_AVAILABLE` is a flat 12 and does not subtract
  `extendedSystems.wellbeing.workedHoursToday`, so an agent that already worked
  a full farm day can still claim 12 ancillary hours; the documented "competes
  with farm chores" behaviour is not implemented. Conversely, settling
  ancillary income never adds hours to `workedHoursToday`, so owner fatigue and
  the capacity fatigue multiplier do not reflect the extra work.
- Exact fix: derive `remaining = max(0, OWNER_ANCILLARY_HOURS_AVAILABLE -
  workedHoursToday)` for the conflict check, and after a successful settlement
  add the accepted hours to `extendedSystems.wellbeing.workedHoursToday` (bounded
  to 24) through the existing wellbeing seam.
- Positive regression: with 10 hours already worked, a 5-hour wage job is
  refused (`CAPACITY_EXCEEDED`); a 2-hour job is accepted and `hoursWorked`
  becomes 12.
- Negative regression: a fresh day with 0 hours still accepts up to 12.

---

## F04-3: Wage rate is caller-supplied and unbounded (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/finance.ts` (lines 2393-2396,
  2553), `src/farmbench/engine/ancillary-income.ts#offFarmWageCents`
- Why: `wageCentsPerHour` is taken directly from the tool arguments with only a
  non-negative clamp. There is no published off-farm wage in the catalog or
  engine, so the caller chooses the rate. The phase cap limits the payout, but
  the rate itself is not a state-derived quantity.
- Exact fix: publish an off-farm wage constant/table (or catalog row) and use
  it, ignoring or rejecting caller-supplied rates; if a rate is intentionally
  variable, validate it against a published band.
- Positive regression: an out-of-band rate is rejected or clamped to the
  published wage.
- Negative regression: a valid rate settles exactly `round(hours * rate)`.

---

## F04-4: `get_owner_status` omits the ancillary hour allowance (Low)

- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/observe.ts#get_owner_status`
  (lines 1700-1712), `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`
- Why: the status payload exposes `hoursWorked`, fatigue, stress, sleep debt and
  band, but not the 12-hour ancillary allowance or the remaining hours, so the
  agent cannot predict the `CAPACITY_EXCEEDED` rejection before calling.
- Exact fix: add `ownerHoursAvailable`/`remainingAncillaryHours` to
  `ownerStatusPayload`, derived from the same constant used by the handler.
- Positive regression: after 10 hours worked the status reports 2 remaining.
- Negative regression: at 0 hours it reports 12.
