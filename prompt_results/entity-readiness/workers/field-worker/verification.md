# Field worker verification

## Fixed evidence setup
- Seed: 42 · Ruleset: current · Opening: `standard` · Horizon: 365 days
- Runtime behaviour: **not re-probed** (no harness, tests, model provider or lat CLI run).

## Verified (source-verified)
- Role `field` is valid and paid from the distinct `field` band (1500–2600¢/h); out-of-band wages
  are rejected.
- Fatigue is exactly `5 × max(0, hours − 8)`, capped at 100; Night recovery is 12 points.
- `ONBOARDING_RAMP_DAYS = 14` (+2 in peak phases), `ONBOARDING_HOURS_MULTIPLIER = 1.25`, vague
  instructions 1.5×; both feed chore hours and crew capacity; ramp persists via hire stamps.
- `FIELD_WORK_MIN_SKILL = 0.5` is a shared constant enforced at binding.
- `soil_test` writes a pending, field-scoped result with a seeded 1–3 day turnaround, resolved by
  `soilTestResultAvailable`.

## Not verified / could not establish
- A fixed-seed 365-day field-worker profitability run and second-season durability (not re-probed).
- Full end-to-end irrigation / harvest-support effect traces (only binding paths checked).

## Commands / queries used
- `rg "soil_test|pendingSoil|soilTest"`
- `rg "field"` over `catalog/data/labour/labour.json` and `labour-management.ts`
- Direct reads: `engine/labour-ramp.ts`, `engine/task-assignments.ts`, `engine/labor.ts`,
  `engine/labor-system.ts`, `engine/workforce.ts`, `engine/scheduler/capacity.ts`,
  `engine/scheduler/index.ts`, `engine/worker-performance.ts`, `engine/crew-morale.ts`,
  `engine/soil-test.ts` (grep hits), `engine/field-state.ts`, `catalog/data/labour/labour.json`,
  `tools/registry/labor.ts`, `tools/registry/labor-payroll.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact / runtime-probed: none.
- historical: prior F-01..F-06 and food-bank caveats were treated as pointers only; not relied on.
