# Stage 1 — Orientation

Question: does the agent see panel and structure condition before a storm?

## Design intent

`lat.md/tool-catalog.md#Observation and memory` says `get_field_status` (1.5) and `get_nav_breakdown` (6.6) are phase-`*` reads; `lat.md/enterprise-economics.md#Diversified enterprises` makes each energy site a structure.

## What works (source-verified)

- `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (`:488-564`) publishes `energySiteStatus[]` with `id`, `fieldId`, `technology`, `condition`, `capacityKw`, `performanceRatio`, `conditionFactor` (`:540-563`). The site id doubles as the structure id assigned in `convertFieldToEnergy` (`diversified-enterprises.ts:633-673`).
- `src/farmbench/engine/observe.ts#buildObservation` (`:2280`) publishes `infrastructure.structures` with `id`, `condition`, `resaleValueCents`, `stormDamagePct`, `floodProtected`, `cause` and optional `enablingTool` (`:1955-1963`); `externalities.environmentalQuality.structureConditionCents` is published at `:1986-1993`.
- `get_observation` supplies the dispatcher seed (`tools/registry/observe.ts:310-320`), while the structure rows are seeded independently of weather.
- Structure repair is exposed: `repair_structure` (`tools/registry/machinery-repair.ts:421`) and infrastructure repair tools.

## What is broken / missing for an AI agent

- `conditionFactor` is published but not `effectiveCapacityKw`; the agent must multiply capacity by condition itself.
- `get_nav_breakdown` reports the aggregate `structureConditionCents`, not a per-structure haircut; matching a damaged panel back to its NAV contribution requires reading both blocks and `scoring.ts#structureWriteDownCents` semantics.

## How to fix

- Add `effectiveCapacityKw` and a per-structure `navWriteDownCents` to the enterprise/status read.
