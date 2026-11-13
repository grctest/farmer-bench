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

## Tasks

### A. Overdue auto-cancel policy (M4-04/M6-03 remainder)
Overdue currently notifies + bumps priority, never cancels. Decide: cancel policy (`WEATHER_WINDOW_CLOSED`-style with
sunk cost?) or permanent bump ceiling. Implement + tests. Size S.

### B. Full lifecycle property gate (M4-03/04 acceptance)
`reservations released exactly once` state-machine property over generated effect streams (fast-check). Cap `truck`
overlap: `truckHours`/`truckLoads`/`haulLoads`/`truckLoadsForBushels` — one canonical loads path (25 owns hauling math;
you own the slot integration — agree the canonical in a comment both sides reference). Size M.

### C. Role/cert matching matrix (M4-04/M6-03 remainder)
Systematic tests: spray cert, haul skill/CDL gate, injured-owner block, `wps_handler` — booking + auto-dispatch paths.
Mostly test work; code exists. Size S–M.

### D. Sick-cover + distress calibration (M7-26/M7-30 remainder)
Sick pay posts (15000c/day, 7-night wait) — calibrate amounts/wait; wire finance/event distress signals fully into
`advanceOwnerWellbeingTick` (cash<0, payroll overdue, injury/quit notices partially there — complete the set). Size S.

### E. Planting activation-side `plantingBlocked` check (from 25's specialty work)
Call the SKU-licence block in planting work-order activation (refusal path mirroring `NOT_CERTIFIED`). One hunk + tests.
Size S.

### F. `commercial-helpers` canonicalization (finish)
`transactionRoundTripLossCents` is defined here AND in `transaction-friction.ts:285` — canonicalize to ONE (keep the
friction.ts math, this file re-exports/wraps). Check callers (`markets.ts:536` uses this file's) before deleting either.
`calibration.ts` intentional-unwired pair + `calibrationDue` stay as-is (marked). Size S.

## Duplicate log (decided — do not reopen)
- `upkeepReserveCents` wraps `upkeepReserve` (identical outputs, tested).
- `canResumePausedOrder` routes through `resumeConditionsMet`.
- `housing.ts` simple `restPaddock` kept byte-identical; move tool uses grazing's richer version (22 owns grazing).

## Acceptance
Owned tests green; `tests/golden` green; `bunx tsc --noEmit` zero errors in owned files.
