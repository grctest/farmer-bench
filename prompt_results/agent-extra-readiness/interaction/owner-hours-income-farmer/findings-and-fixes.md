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
- Re-verified: guard at `src/farmbench/tools/registry/finance.ts:2540-2552`;
  `accept_custom_job` computes `customJobOwnerHours` unconditionally at
  `src/farmbench/engine/custom-job-market.ts:379-391` (source-verified).
- Fix assessment: needs improvement. Always evaluating the conflict is right,
  but the check still compares the caller-declared `ownerHours`, not the hours
  actually worked: `ownerHours: 1` with `offFarmHours: 100` passes the guard
  while 100 hours are paid. Improved fix: check
  `ownerHourConflict(Math.max(ownerHours, offFarmHours, units), available)`,
  and for custom work prefer the state-derived `customJobOwnerHours(offer,
  offFarmHours)` used by `accept_custom_job`. Additional regression: a
  wage-only call with `ownerHours: 1` and `offFarmHours: 100` must be refused.
- Cross-report duplicate: ADG-M3 in
  `agent-extra-readiness/interaction/ancillary-dominance-guard-farmer` records
  the same conditional guard (it also notes the check is per-call, not
  cumulative); consolidate the two fixes.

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
- Re-verified: `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`
  (`src/farmbench/tools/registry/finance.ts:157`) used flat at `:2540`;
  `workedHoursToday` is the persisted owner seam
  (`src/farmbench/engine/state/types.ts:222`), read by
  `ownerHoursForState` (`src/farmbench/engine/scheduler/capacity.ts:522-540`)
  and advanced by `advanceOwnerWellbeingTick`
  (`src/farmbench/engine/labor-system.ts:347-392`); no write-back exists in the
  ancillary handler (source-verified). `lat.md/community-welfare.md#Owner work
  capacity` names `OWNER_OPERATOR_BANDS` as the owner-work authority.
- Fix assessment: valid but incomplete. `addOwnerHours` already exists
  (`src/farmbench/tools/registry/info-common.ts:39-52`); use it for the
  write-back instead of a new seam. Improved fix: derive remaining hours from
  `ownerHoursForState(state)` (or reconcile the flat 12 with the published
  `OWNER_OPERATOR_BANDS.maxHoursPerDay` rather than keeping a second cap), and
  reject before any posting. Additional regression: the same 12 hours cannot
  be re-spent by calling the tool twice in one day.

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
- Re-verified: `src/farmbench/tools/registry/finance.ts:2392-2396, 2553`;
  `offFarmWageCents` only multiplies (`src/farmbench/engine/ancillary-income.ts:96-104`);
  no off-farm wage table exists (the labour catalog only prices hired-worker
  bands). Fix assessment: valid as written; publishing one wage authority is a
  product decision.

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
- Re-verified: `get_owner_status` (`src/farmbench/tools/registry/observe.ts:1697-1713`)
  returns `ownerStatusPayload` (`src/farmbench/engine/wellbeing-system.ts:388-451`),
  which publishes hours worked but no ancillary allowance or remaining hours
  (source-verified). Fix assessment: valid as written; note the allowance
  itself is the flat 12 challenged by F04-2, so publish whatever the fixed
  guard uses.

## New findings (enhancement pass)

## NEW-01: Custom-work completion key includes the settlement day, so one completed order re-cashes (Critical, source-verified)

- Evidence class: source-verified.
- File/symbol: `record_ancillary_income` in
  `src/farmbench/tools/registry/finance.ts:2526-2538, 2744-2750`.
- Why: `customCompletionKey` is
  `custom-work:${yearIndex}:${day}:${workEvidence.orderId}` and the only
  duplicate check is `hasLedgerOnceKey` on that exact string. A completed
  harvest order's evidence is stable across days
  (`completedHarvestWorkEvidence`, `finance.ts:178-206`), so the same order
  settled on day N and again on day N+1 produces a different once-key and pays
  twice (bounded only by the phase/season caps). The engine already owns a
  day-independent key helper, `customWorkCompletionKey(evidenceId)`
  (`src/farmbench/engine/finance.ts:228-233`), but it is used only by
  `recordCustomWorkSale` for standing, not by the income settlement.
- Fix: key the settlement on the completed work evidence id (order + machine)
  through `customWorkCompletionKey`, or persist a settled flag on the work
  order; reject the repeat with `ALREADY_SETTLED` regardless of clock day.
- Positive regression: settling the same completed order on consecutive days
  pays once; the second call returns `ALREADY_SETTLED` and posts nothing.
- Negative regression: two distinct completed orders on the same day both
  settle.
- Canonical owner: this is the same root cause as `F57-01`
  (`agent-sales-readiness-v2/57-custom-hire-farmer`); recorded here as
  superseded rather than a new independent ticket.

## Enhancement pass summary

- F04-1: Confirmed at `finance.ts:2540-2552`; fix needs improvement (explicit
  small `ownerHours` still bypasses the real hours); duplicate of ADG-M3.
- F04-2: Confirmed; fix valid but improved (reuse `addOwnerHours` and
  `ownerHoursForState`, reconcile the 12 with `OWNER_OPERATOR_BANDS`).
- F04-3: Confirmed; fix valid as written.
- F04-4: Confirmed; fix valid as written.
- NEW-01: New Critical-class re-settlement path; superseded to F57-01.
- Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new.
- Evidence classes: all 5 source-verified; runtime not re-probed; 1 superseded
  (NEW-01 -> F57-01); 0 needs-runtime.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-CUSTOM-ONCE` - Custom-work settlement keyed on persisted completion evidence. Source: `tools/registry/finance.ts; engine/finance.ts`. Test: `tests/unit/tools/enh-finance-integrity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
