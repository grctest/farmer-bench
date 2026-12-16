# Verification - neglect and omission clock

## Source-derived checks performed
- Read `src/farmbench/engine/care.ts` (careStatus, herdIsNeglected, claim guards, recordCareTask) - lines 370-560.
- Read `src/farmbench/engine/waste-system.ts` (duty costs, collection helpers, liability cap/accrual, Night tick) - lines 1-150, 150-340, 440-590, 880-960.
- Read `src/farmbench/engine/finance-upkeep.ts` (accrual keys, annual cap, posting) - lines 1-130.
- Read `src/farmbench/engine/machinery.ts` (service interval, hours-until-service, wear, breakdown hazard) - lines 225-364, 700-759.
- Read `src/farmbench/engine/livestock-health.ts` (recordTreatment, withdrawal math, sale eligibility) - lines 130-259.
- Read `src/farmbench/engine/scheduler/carry-over.ts` (pausedDays on absolute ordinals, cancel kind, autoResumeDecision) - lines 320-389, 630-749.
- Grepped `lastCollectionDay`/`lastCollectionYearIndex` across `src/farmbench` - three readers share the same-year guard.

## Replay / year-boundary assertions
- Waste missed-collection marker is year-scoped and the reader is same-year, so a boundary miss is unobservable (F-02-01).
- Deferred-upkeep totals are year-keyed and survive rollover; only the cap derivation is unstable (F-02-02).
- Paused work-order ages use absolute ordinals and survive rollover (`pausedDays`).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or live provider were run.
- Every verdict is source-derived; no runtime success is claimed.
- The 730-day and seeds 2/3 checks were reasoned from absolute-ordinal code, not executed.
