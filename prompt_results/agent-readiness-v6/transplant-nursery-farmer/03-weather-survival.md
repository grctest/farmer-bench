# 03 — Weather survival

Stage question: do `transplantWeatherFactor` and batch health reach stand
population and quality, so a weather-killed plug cannot become a full-value
crop? **Health: yes (prompt note stale). Weather factor: cosmetic; frost is
handled by a separate gate that blocks planting, but its failure roll has no
consumer (F102-01, High, narrowed).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Weather factor | `transplantWeatherFactor(seed, day)`: tMin ≤0 ⇒ 0.9, ≤5 ⇒ 0.95, else 1 (`transplants.ts:276-282`). Sole use: scaling `establishmentBonusPct` (max 0.025) in `useTransplantBatch` (`:327-335`) — worst case turns +2.5% into +2.25% | source-verified |
| Batch health field | `TransplantBatchState.healthPct?` (`:81`); `transplantHealthPopulationFactor = clamp(health/100)` (`:165-171`) | source-verified |
| Night health driver | `advanceTransplantNight` (humidity-disease loss 1.5/pressure/night, +0.25 recovery) called from the Night pass (`labor-system.ts:841-842`) | source-verified |
| Health → population | `useTransplantBatch` stamps `field.transplantHealthPct` when health<1 (`:336`); `applyPlantCompletion` multiplies `planterPopulationFactor` by it (`crop-completion.ts:896-901`) — a diseased batch genuinely thins the stand | source-verified |
| Frost planting gate | `createPlantingWorkOrder` derives forecast from seeded daily weather (caller forecast echoed in `ignoredArgs`), `frostPlantingGate` blocks tender crops at/below hardiness without override (`registry-work-order-planting.ts:1317-1358`, `water-rights.ts:1230-1282`). All 6 transplant crops are tender (+2 °C, `water-rights.ts:1163-1182`) | source-verified |
| Dead failure roll | When gated with override, effect data stamps `frostStandFailed = plantingFrostStandFails(…failedStandRisk 0.3/0.65)` (`registry-work-order-planting.ts:1364-1376`); grep-verified: **no consumer** of `frostStandFailed`/`failedStandRisk` exists in engine completion — the roll is written and dropped. `frostRiskFlag` likewise has no settlement consumer (invariant type-check only) | source-verified |

## Why the prompt's F102-01 is only half still open

"Frost-killed plug establishes a full-value crop" is blocked on the public
path by the frost gate: `plant_transplants` forwards no `frostOverride`
(`crop-animal-expansion.ts:898-906` passes only field/crop), so tender-crop
planting into forecast frost returns `FROST_RISK` and the batch survives for
retry. Simultaneously that means there is **no override recovery path** on
this tool, and on the direct `plant_field` path (where override exists) the
seeded stand-failure roll is dead — an overridden frost planting establishes
at full population. `transplantWeatherFactor`'s 0.9 branch is near-unreachable
via `plant_transplants` (gate blocks tMin ≤2 °C first, buffer aside).

## Trace

Nursery Night (disease health) → planting morning: weather factor shrinks
bonus only; frost gate (seeded forecast) blocks or stamps dead roll →
completion scales population by batch health, never by weather. Fix in
findings F102-01.
