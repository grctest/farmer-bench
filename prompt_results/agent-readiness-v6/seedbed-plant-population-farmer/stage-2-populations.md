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
| Observable/recoverable | partial | out-of-band warning only; target not surfaced by `get_field_status` |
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

- SP-01 (Medium): the persisted target population is not surfaced by `get_field_status`.
  It is readable through `get_replant_advice` (`stand?.targetPlantsPerAcre`,
  `observability.ts:2729`), but a plain field status read omits it, so the agent must know to
  call a second tool to see its own population target. See findings-and-fixes.md.
