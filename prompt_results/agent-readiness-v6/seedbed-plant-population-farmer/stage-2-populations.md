# Stage 2 - Populations (guide, planting rate, target population)

Verdict: **Partially functional** - no catalog-default target, so thin-stand alerts are dead by default. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_seed_population_guide`, `plant_field {seed_units, targetPopulationPerAcre?}` registered once. |
| Reachable | pass | Requires seed inventory and a runnable/queued planter. |
| Executed | pass | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` converts lb/ac or bu/ac to seeds/ac; the handler validates the caller target against the crop population band. |
| Effective | **partial**: the stand stores `targetPlantsPerAcre` only when the caller supplied `targetPopulationPerAcre` (`registry-work-order-planting.ts:959`, `:1348`); `replantAssumptionsFor` (`:575-598`) then must fall back to `populationFactor`. `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` already publishes per-crop targets but no planting path reads them as a default, so thin-stand/replant alerts are inert unless the agent remembers to pass a target. |
| Observable / recoverable | pass | Out-of-band targets return `VALIDATION_ERROR` with the band. |
| Settled / durable | pass | Population factor persists on the stand. |
| Repeatable / economical | pass | Multiple plantings per season. |

## Trace

- Tool: `plant_field`.
- Engine: `seedRateSeedsPerAcre`, `seedPopulationBandFor`, `replantAssumptionsFor`, `REPLANT_TRIGGERS`.
- Handler: `createPlantingWorkOrder`.
- Persisted state: stand population fields.
- Observation/alert: replant advice.
- Ledger/NAV: seed cost, growing-crop value.
- Exact symbols as above.

## Notes

F-SP-02 in findings-and-fixes.md.
