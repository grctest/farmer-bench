# Verification - maintenance debt and capacity cascade

## Source-derived checks performed
- Read `src/farmbench/engine/machinery.ts` service/wear/hazard (225-364), repair/valuation (440-549), service overdue/neglect (700-759).
- Read `src/farmbench/engine/finance-upkeep.ts` accrual keys/cap/posting (1-130).
- Read `src/farmbench/engine/scheduler/carry-over.ts` cancel parity (320-389) and resume state machine (630-749).
- Grepped `lastServiceEngineHours` writers: `src/farmbench/engine/scenario.ts:604`, `src/farmbench/tools/registry/machinery.ts:1873`, `src/farmbench/engine/shop.ts:427`, `src/farmbench/engine/machinery-system.ts:2726`.

## Replay / year-boundary assertions
- Machine condition, hours, odometer and lay-up year persist; prior-year lay-up does not leave a phantom slot.
- Upkeep accrual totals persist per year; the cap derivation is not stable within the year (F-09-02).
- A missing baseline hides overdue service rather than failing closed (F-09-01).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- All verdicts are source-derived; no runtime capacity cascade is claimed.
