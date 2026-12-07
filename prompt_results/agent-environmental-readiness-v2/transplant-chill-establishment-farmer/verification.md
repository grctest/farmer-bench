# Verification — transplant-chill establishment farmer

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**.

## What was verified

- `TRANSPLANT_CROPS` is a published table: `src/farmbench/engine/transplants.ts:18`.
- `transplantWeatherFactor` reads seeded weather: `transplants.ts:342-351`.
- `useTransplantBatch` is called by a live tool:
  `src/farmbench/tools/registry/crop-animal-expansion.ts:969`.
- One-shot consumption: `transplants.ts:420-426`.
- Bonus/health reach population: `crop-completion.ts:922-934`,
  `crop-zone-commit.ts:275-288`.
- Population reaches yield: `yield.ts:12-23`, `crop-zones.ts:483-501`.
- Factor is regime-blind: `transplants.ts:347` omits the regime argument.

## What was not verified

- Economic cold-vs-warm difference (no runtime).
- Whether nursery night-temperature telemetry exists elsewhere (not in the
  batch readout traced here).

## Queries run

- `transplantWeatherFactor|useTransplantBatch|TRANSPLANT_CROPS`
- `transplantBonusPct|transplantHealthPct`
- `population|yieldPotential` in `src/farmbench/engine/yield.ts`
- `population` in `src/farmbench/engine/crop-completion.ts`

## Evidence summary

Hand-off and stage-consequence are fully functional. Weather-factor and
orientation are partial. Profit is not verifiable economically.
