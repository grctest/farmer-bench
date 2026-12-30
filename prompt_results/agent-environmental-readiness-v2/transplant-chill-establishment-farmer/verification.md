# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed (1) dispatcher/engine probes stored under `probes/`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Notes |
|---|---|---|---|---|---|
| `src/farmbench/engine/transplants.ts#transplantWeatherFactor` | yes | yes | yes | 1 | exported helper; no production caller (production uses `transplantEstablishmentPreview`) |
| `src/farmbench/engine/transplants.ts#useTransplantBatch` | yes | yes | yes | 3 | `plant_transplants` caller plus tests |
| `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS` | yes | yes | yes | 7 | published nursery profiles |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | 11 | resolves; does **not** handle planting (handled in crop-completion / crop-zone-commit) |
| `src/farmbench/engine/yield.ts#yieldPotential` | yes | yes | yes | 182 (name substring) | live population-to-yield factor |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 48 (name substring) | reads growing-crop value into NAV |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 | note from prompt |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 | note from prompt |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 | note from prompt |

## Additional symbols inspected

- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line ~785) — whole-field planting settlement; throws on transplant population factor (F-01).
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (line ~1089) — zoned settlement; propagates F-02.
- `src/farmbench/engine/crop-zones.ts#validateZonePlant` (line ~343, error at ~421) — 0.2..1.5 population floor.
- `src/farmbench/engine/transplants.ts#transplantEstablishmentPreview`, `#transplantNightForecast`, `#MAX_TRANSPLANT_CELLS`, `#raiseTransplants`, `#restoreTransplantBatchAfterAbandonedPlanting`.
- `src/farmbench/engine/weather.ts#weatherForRunDay`, `#weatherForStateRead`, `#weatherForField`, `#dailyWeather`.
- `src/farmbench/engine/observe-views.ts#transplantView`.
- `src/farmbench/tools/registry/crop-animal-expansion.ts` (`raise_transplants`, `plant_transplants`).
- `src/farmbench/tools/registry-work-order-planting.ts` (`createPlantingWorkOrder`, `createZonedPlantingWorkOrder`, `seedPopulationOutcome`).
- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`.
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`.

## Source files cited

- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/transplants.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/catalog/seed-populations.ts` — present

## lat.md references

| Reference | Resolved | Relevance |
|---|---|---|
| `lat.md/crops.md#Tillage strategy and field plans` | yes | nursery batches/hand-off paragraph |
| `lat.md/crops.md#Planting timing and weather losses` | yes | planting risk/settlement |
| `lat.md/weather.md#Daily weather` | yes | night minimum source |
| `lat.md/enterprise-economics.md#Ancillary income` | yes | resolves, but nursery batch value is actually in `crops#Greenhouse climate and IPM` / `TRANSPLANT_CROPS` |
| `lat.md/crops.md#Greenhouse climate and IPM` | yes | nursery batch contract, batch health, hand-off |

## Runtime probes (seed 1)

| Probe | Command | Key verified output |
|---|---|---|
| `probes/probe-orientation.seed1.ts` | `bun ...` | `obs.transplants` present after raise; `nightMinC -1.3`, `weatherFactor 0.9`, `expectedEstablishmentPct 90`, `readyNow true`, 7-night forecast |
| `probes/probe-weather-factor.seed1.ts` | `bun ...` | factor distribution `0.9:123`, `0.95:41`, `1:201`; preview matches exported factor 365/365; 18-day persisted-climate mismatch; 19-day field-climate mismatch |
| `probes/probe-handoff.seed1.ts` | `bun ...` | active order: batch consumed once (0), order factors `0.9`/`0.01`; queued path: batch stays 1, `activate_work_order` `OK/alreadyScheduled`, retry `FIELD_CROP_WORK_PENDING` |
| `probes/probe-settlement-blocker.seed1.ts` | `bun ...` | zoned: `zone commit failed ... populationFactor must be within 0.2..1.5`; whole-field: `planting work order WO-001 has inconsistent seed data` |
| `probes/probe-profit-consequence.seed1.ts` | `bun ...` | cold vs warm: 10.88% yield-potential loss; 4,121 vs 4,624 cents; bonus rounding table; full-field cells 4.2M vs 20k cap |

## Method notes

- Probes use `createRun({ seed: '1' })`, `createSession`, and `invokeTool` from the public dispatcher. Time-consuming day advancement was avoided by cloning the batch's `readyDay` to the current day where the probe only needs to read the card or submit the hand-off; this is noted in the probe source comments. The settlement blocker probe removed zones only in an in-memory clone to exercise the standard whole-field path; the default shipped path is zoned.
- No production `src/`, test, catalog, config or `lat.md/` file was modified.
- `lat.md` non-test docs were read; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded per the prompt.

## Summary

- Anchors checked: 9 (all resolve)
- Prompt-listed source files: all present
- Prompt-listed lat.md references: 4/4 resolved
- Runtime probes executed: 5
- Overall verdict: **Broken** (settlement blockers F-01 / F-02; queued hand-off F-03; weather-resolution caveat F-04)
