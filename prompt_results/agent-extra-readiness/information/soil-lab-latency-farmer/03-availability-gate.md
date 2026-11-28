# Stage 3 — Availability gate

## Contract

Results and any credit must be withheld until the scheduled availability day.

## Implementation and live-caller chain

`soilTestResultAvailable` (`engine/soil-test.ts:430-438`) compares absolute run days. Live callers: `get_soil_report` (`tools/registry/observe.ts:889`), `get_corn_mrtn_n_rate_band` (`:718`), `soil_test` (`field-work.ts:863`) and `w3-read-tools.ts:297-298`. `get_soil_report` publishes `status: pending|complete` (`:922`) and omits composites/credit until available (`:973-1006`).

## Evidence

- **source-verified:** all four caller chains above.
- **runtime-probed:** seed 1 immediately after submit, the credit consumers return no completed test (`bandNitrateCredit.available=false`, `appliedNitrateCreditKgHa=0`).

## Verdict

**Works.** The gate is correctly consulted by every consumer found in `src/`. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
