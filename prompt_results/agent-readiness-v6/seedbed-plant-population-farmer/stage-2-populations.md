# Stage 2 -- Populations

`get_seed_population_guide` then `plant_field` with `seed_units`/`seedUnits` and optional
`targetPopulationPerAcre`/`targetPopulation`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `plant_field` in `fieldWorkToolEntries`; guide in `w3ReadToolEntries` |
| Reachable | pass | `*` phase, traffic gate with override |
| Executed | pass | `createPlantingWorkOrder` validates and normalises population |
| Effective | pass | population feeds `populationYieldFactor` (`crop-interventions.ts:92`) |
| Observable/recoverable | pass | `get_field_status` publishes `targetPlantsPerAcre` and the `establishment` block (`populationFactor`, `seedPopulationBand`); out-of-band values warn |
| Settled/durable | pass | `targetPlantsPerAcre` persisted on stand (`crop-completion.ts:1119`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `get_seed_population_guide`, `plant_field`.
- Handler: `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`).
- Engine: `seedRateSeedsPerAcre` (`src/farmbench/catalog/seed-populations.ts:203`),
  `seedPopulationBandFor` (`:224`), `populationYieldFactor`
  (`src/farmbench/engine/timing-curves.ts`).
- Validation: population must be finite and positive (`registry-work-order-planting.ts:931`);
  far-from-band values are rejected (`:951`); out-of-band is warned (`:1007`).
- Capping: `populationFactor = Math.min(1, seedUnits / targetUnits)`
  (`registry-work-order-planting.ts:996`).
- Persisted state: `effectData.targetPopulationPerAcre`, stand `targetPlantsPerAcre`.
- Source symbol: `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`,
  `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`.
- Evidence class: **source-verified**.

## Findings at this stage

- SP-01 (Medium) is **[INVALIDATED]** in the enhancement pass: `get_field_status` now surfaces
  the persisted target (`observability.ts:640-645`) and the settled `establishment` block with
  `populationFactor` (`observability.ts:1145-1150` -> `w3-read-tools.ts:84-104`). The stage is
  fully functional on the observation gate. See findings-and-fixes.md.
