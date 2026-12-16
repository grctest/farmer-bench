# Findings and fixes - livestock worker

## LW-A1 - Night work is fatigue exposure but has no cash premium path found (Medium)

- Evidence: `nightWorkExposure` drives the Night fatigue/recovery pass (`src/farmbench/engine/labor.ts:122-130`), while the Overtime flag is a separate `updateWorkerDay` input (`labor.ts:171-191`). No `night premium` symbol was found in the labour payroll path during this pass.
- Fix: either document that night work is paid only through overtime hours, or add a published night differential to `updateWorkerDay`.
- Positive regression: a `lambing_watch` night books exposure and the pay readout explains the premium/overtime treatment.
- Negative regression: a day chore books no exposure.

## LW-A2 - Late/no-show statuses are consequential but only on the duty path (Medium)

- Evidence: half pay for late and no pay for no-show on duty days (`src/farmbench/engine/workforce.ts:773`), morale -2/-5 (`:648`, `:803`), but a no-show leaves the underlying care ledger unfed and the observation only shows an alert.
- Fix: surface the specific unmet care task and a reassignment enabling tool on the no-show notice.
- Positive regression: no-show notice names `bedding` and `assign_task`.
- Negative regression: a present duty emits no reassignment hint.

## LW-A3 - Prior caveat LW-01 not re-confirmed (Low, historical)

- Evidence: the prompt records that Night standing-duty rounds bypass care-task cost and domain settlement; this pass did not isolate the bypass.
- Fix: re-probe a Night duty round against a herd care ledger.
- Positive regression: a Night feed duty debits the care cost once.
- Negative regression: a second Night tick does not double-debit.
