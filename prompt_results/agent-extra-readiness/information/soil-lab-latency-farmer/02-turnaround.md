# Stage 2 — Turnaround

## Contract

Turnaround must be a bounded, seed-addressed draw in business days (`lat.md/precision-agronomy.md#Soil testing`).

## Implementation and live-caller chain

`soilTestTurnaroundDays` (`engine/soil-test.ts:308-313`) maps a uniform draw to 1/2/3 days at 25/60/15. `createSoilTestRecord` draws with `uniform(seed, 'agronomy.soil_test', absoluteDay, phase, 0)` at `:381-388`, then `addSoilTestBusinessDays` (`:316-340`) walks the no-leap weekday calendar, skipping Saturday/Sunday. `assertSoilTestRecord` (`:648-659`) re-derives `availableAt` and rejects drift.

## Evidence

- **source-verified:** live caller `createSoilTestRecord:381-392`; validator caller `assertSoilTestRecord:648`, itself invoked from `invariants.ts:478-480`.
- **committed-artifact:** constants and error model at `soil-test.ts:11-29,87-106`.

## Verdict

**Works.** Turnaround is bounded, seed-addressed, business-day accurate and invariant-validated. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
