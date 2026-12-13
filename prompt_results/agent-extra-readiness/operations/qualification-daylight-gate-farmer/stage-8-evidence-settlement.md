# Stage 8 - Evidence and settlement

## Is the gate in settled work or advisory?

Source evidence that bindings settle only through the gates:

- An order becomes active only via `reserveWorkOrder` + `activateWorkOrder` after `operatorQualifiedForOperation` and `availableSlotsFor` succeed (`src/farmbench/engine/scheduler/index.ts:1253-1350`).
- Progress posts fuel/wear/ledger costs only for `result.progressed` orders (`index.ts:2462-2500`), which are exactly the bound-and-worked ones.
- Operator hours are recorded against the absolute day (`recordOperatorHoursWorked`, `index.ts:1520-1535`), so the daily band is settlement-visible.
- Pauses are persisted status writes (`pauseWorkOrder`, `work-orders.ts:799-822`) and are surfaced in the observation (`carryoverObservation`, `observe.ts:3130-3160`).

## What is not proven here

- No fixed-seed 365-day run was executed in this batch; the claim that a whole season settles with only legal bindings is **not re-probed**. It rests on the call graph above.
- The ordering of systems (scheduler before machinery, `systems.ts:171-181`) means a repair resume happens after the scheduler in the same tick; this is covered in the paused-TTL audit, not re-probed here.

## Verdict

The gates are functional and observable, not cosmetic. The open items are the owner-gate asymmetry (F2), the stale owner-eligibility claims in docs (F1), the coarse daylight readout (F3) and the phase-length prefilter (F4).
