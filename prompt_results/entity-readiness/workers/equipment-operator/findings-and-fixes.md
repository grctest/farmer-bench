# Findings and fixes

Six findings: **0 Critical · 0 High · 1 Medium · 5 Low**. Every entry names an exact source symbol and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file was modified by this audit.

## OPE-01 (Medium) — `set_worker_schedule` silently cancels approved rest

- Evidence: the handler writes `timeOffDays: numberArg(input,'timeOffDays',0)` and shift/housing unconditionally (`src/farmbench/tools/registry/labor.ts:1000-1030`), while the description mentions only `escalationContact` (`964-966`); `rest_worker` sets `timeOffDays` for recovery (`labor.ts:864-870`).
- Impact: a call meant to set a contact or shift erases a rest booking, returning an exhausted hand to availability.
- Fix: preserve the existing `timeOffDays`, `shiftHours` and `housing` when the argument is omitted (patch semantics), and describe every accepted argument.
- Positive regression: after `rest_worker`, calling `set_worker_schedule {workerId, escalationContact}` keeps `timeOffDays`.
- Negative regression: an explicit `timeOffDays: 0` still clears leave.

## OPE-02 (Low) — Stale wage range in the contract

- Evidence: `operator` resolves to the `machinery` band 1800–3200¢ (`labour-management.ts:130-146`; `catalog/data/labour/labour.json`); the contract says 1500–3200¢.
- Fix: update the contract to the per-role band (1500–2600 field, 1800–3200 machinery).
- Positive regression: an operator at 1500¢ is rejected with `WAGE_OUT_OF_BAND`.
- Negative regression: a field hand at 1500¢ is accepted.

## OPE-03 (Low) — "$50 hiring cost" description ignores surge

- Evidence: description `labor.ts:322`; actual `hiringCostCents = 5,000 × surge × upcharge` (`labour-management.ts:677-693`, surge 1.25–1.4).
- Fix: state "base $50, surged in peak windows and for low-reliability hires".
- Positive regression: a harvest hire's result `hiringCostCents` exceeds `hiringBaseCents` and the description matches.
- Negative regression: an off-peak reliable hire costs exactly 5,000¢.

## OPE-04 (Low) — `rollInjury` has no direct seam

- Evidence: private function (`labor-system.ts:253-323`).
- Fix: export a pure injury-roll helper.
- Positive regression: a unit test forces an injury from a fixed seed.
- Negative regression: an uninjured Night leaves state unchanged.

## OPE-05 (Low) — Citation drift for calibration/cold-start

- Evidence: the contract cites the scheduler; the live split is `scheduler/machine-capability.ts` (pre-bind) and `machinery-system.ts` (application consequences).
- Fix: update the documentation references.
- Positive regression: doc links resolve.
- Negative regression: gate behavior unchanged.

## OPE-06 (Low) — Shift is a scheduling bound, not the work cap

- Evidence: hire validates `shiftHours ≤ 12` (`labor.ts:493-505`) but the actual cap is `shiftHours × 1.5` (`labor.ts:536-555`). The 12 h entry bound and the 18 h work cap are different numbers in different places.
- Fix: publish one owner-facing band description ("shift ≤ 12, work ≤ 1.5 × shift").
- Positive regression: an 8 h-shift operator is refused a binding that would exceed 12 h for the day.
- Negative regression: a 12 h-shift operator can book up to 18 h with overtime.

## Re-verified prior-run items (not re-reported)

- Hire description requiring earned certs holds: `labor.ts:508-522`.
- `assign_task` passes the real overtime flag/multiplier: `labor-system.ts:786-800`.
- Cold-start and trafficability are shared pre-bind gates in `scheduler/machine-capability.ts`
  (`262-310`).
- Prior "stale wage numbers" and "private Night helpers" items reproduce here as OPE-02 and OPE-04;
  citation drift reproduces as OPE-05.
