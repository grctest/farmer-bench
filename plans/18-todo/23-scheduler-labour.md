# 23 — Scheduler, Labour, Wellbeing, Upkeep (remaining wiring)

Merged best-concept items: M4-03/04/06/08 remainder, M6-04 (done — regression guard), M7-21, M7-22 remainder, M7-26 remainder,
M7-30/31 remainder, M7-35/42 remainder, M7-04 remainder, spray-activation gate, `commercial-helpers` canonicalization.
Lane: coding.

## Owned files (exclusive)

`engine/scheduler/*`, `engine/labor*.ts`, `engine/wellbeing-system.ts`, `engine/upkeep.ts`,
`engine/household-system.ts`, `engine/commercial-helpers.ts` (**canonical home** — no other chunk touches this file),
`engine/carry-over.ts`, `tools/registry/scheduler.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/labor.ts`.
Tests owned: `*scheduler*`, `*queue*`, `*work-order*`, `*labour*`, `*labor*`, `*wellbeing*`, `*upkeep*`, `*carryover*`,
`*carry-over*`, `*t8*`, `*task-assignment*`, `*chore*`, `*household*`, `*calibration*`, `*safety-wellbeing*`, `*pay*`.

## Already wired (do not re-do)

Slip coupling, overhead reserve in dispatch, time-weighted upkeep accrual, predicted-clear readout, resume telemetry +
machine-handover reassign, truck slots, overdue notice + priority bump, payroll posting via the `pay_payroll` tool (`labor-payroll.ts` canonical — partial payment, cash gate,
comp premium; the duplicate in `registry/labor.ts` was deleted 2026-11-12); the Night tick ages the bill and quotes
(never posts) the compounding fine, so the T11 deadline acceptance stays reachable,
skills/cert filter in auto-dispatch, household seam + injury roll + sick pay, real `ownerStatus`, spray `wps_handler` gate.
`M6-04` round control confirmed complete — touch nothing (regression guard only).

## Done 2026-11-13 (erased from the task list — verified in tree + tests green)
- Overdue auto-cancel policy: `overdueCancelDue` + `OVERDUE_AUTO_CANCEL_DAYS = 21` wired in the scheduler night block + tested (task A below is superseded).
- Full lifecycle property gate: `work-order-lifecycle-property.test.ts` green (reservations released exactly once over generated streams; tick over-subscription guard incl. trucks).
- Distress wiring complete: `ownerDistress` covers cash<0, overdraft days, mandatory-payment failure, default, insolvency, payroll overdue + assessed penalty, owner injury, injury/quit/comp-claim notices (task D wiring done; amounts are calibration).
- Planting-side `plantingBlocked` SKU-licence gate with `PLANTING_BLOCKED` refusal in work-order activation (task E below is done).
- Commercial-helpers canonicalization: `transactionRoundTripLossCents` delegates to friction math (dup documented with needs-from note); `canResumePausedOrder` routes through `resumeConditionsMet` (task F below is done).
- Duplicate `pay_payroll` in `registry/labor.ts` deleted (canonical tool is `labor-payroll.ts` — partial payment, cash gate, comp premium, correct memo). Night auto-post reverted: the tick ages/quotes only, preserving the T11 deadline acceptance (T11 ×3 green again).

## Tasks

### A. Combine-intake + safety-inspection consumption (from chunk 25)
- Consume `harvestIntakeCeiling().pauseCombines` (elevator.ts, exists unconsumed) as a combine work-order pause.
- Consume `safety_inspection` schedule items (`scheduleSafetyInspection`/`completeSafetyInspection` exist, zero callers): pause affected ops while an inspection item is open.
- Export `overdueDays` (and related constants) via public-engine (barrel untouched so far).
Size S.

### B. Truck-loads canonical comment (remainder of the property gate; tests green)
Property tests green. Remaining: agree the one canonical loads path with chunk 25 in a comment both sides reference
(`truckHours`/`truckLoads`/`haulLoads`/`truckLoadsForBushels`). Size XS.

### C. Role/cert matching matrix (M4-04/M6-03 remainder)
Systematic tests: spray cert, haul skill/CDL gate, injured-owner block, `wps_handler` — booking + auto-dispatch paths.
Mostly test work; code exists. Size S–M.

### D. Sick-cover + distress calibration (wiring done 2026-11-13; amounts are calibration)
`ownerDistress` now covers the full signal set; sick pay posts (15000c/day, 7-night wait). Remaining: calibrate amounts/wait (Lane-A-adjacent magnitudes, no code structure change). Size XS.

### E. (Done 2026-11-13 — erased; gate verified in activation.)

### F. (Done 2026-11-13 — erased; wrapper delegates + dup documented with needs-from note.)

## Duplicate log (decided — do not reopen)
- `upkeepReserveCents` wraps `upkeepReserve` (identical outputs, tested).
- `canResumePausedOrder` routes through `resumeConditionsMet`.
- `housing.ts` simple `restPaddock` kept byte-identical; move tool uses grazing's richer version (22 owns grazing).

## Acceptance
Owned tests green; `tests/golden` green; `bunx tsc --noEmit` zero errors in owned files.
