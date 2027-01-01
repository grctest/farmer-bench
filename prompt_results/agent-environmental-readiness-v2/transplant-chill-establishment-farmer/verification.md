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

## Post-implementation verification (2026-12-30)

Re-ran targeted checks against the current tree after implementing F-01..F-08 and the stage-1 fixes.

| Command | Result | What it verifies |
|---|---|---|
| `bun test tests/unit/transplant-chill-settlement.test.ts` | **6 pass, 0 fail** | zoned + whole-field transplant settlement, basis-point bonus, persisted-climate/microclimate preview, queued hand-off consumption + activation |
| `bun test tests/harvest-context.test.ts -t "transplant health provenance"` | **1 pass, 0 fail** | batch health and weather factors scale the persisted field bonus |
| `bun test tests/unit/entity-readiness/equipment-greenhouse.test.ts` | **25 pass, 0 fail** | greenhouse/transplant helper invariants remain intact |
| `bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-settlement-blocker.seed1.ts` | zoned `tickError: null`, whole-field `completionError: null` | both settlement blockers are resolved |
| `bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-orientation.seed1.ts` | card present, `establishmentBasis: "seeded night minimum times batch health; the same estimate is banked at hand-off settlement"`, `targetPlantsPerAcre: 5000`, `coverageAcres: 4`, `costCents: 160000` | orientation now publishes batch sizing and the settling basis |
| `bunx biome check` on touched files (see implementation run) | no errors | formatting/lint check on touched files |

### Root-cause fixes verified

- **F-01:** `applyPlantCompletion` now derives the expected population factor from `transplantBatchSnapshot.cells / (transplants-per-acre × order.acres)`; a 20,000-cell dry-bean order completes with `populationFactor 0.1`.
- **F-02:** `validateZonePlant`, `plantZone` and the zone state invariant allow `transplantScaled` factors below 0.2; the zoned settlement tick succeeds.
- **F-03:** `plant_transplants` consumes the batch and stamps the chill factor for both active and queued orders; `activateOperationWorkOrder` promotes an explicitly bound queued order; binding refuses/queues with an actionable planter path.
- **F-04:** preview, forecast, hand-off and frost gate share `weatherForField` with persisted `state.climate` and the field microclimate; verified 0/365 factor mismatch against `weatherForField` with context and 0/365 persisted-climate mismatch without microclimate.
- **F-05:** bonuses are kept in basis points (`0.02 × 0.9 = 0.018` for pumpkin on a cold hand-off), not rounded to whole percent.
- **F-06:** `MAX_TRANSPLANT_CELLS` is 5,000,000 (enough for a full 40-acre stand of every transplant crop); `TRANSPLANT_CROPS` publishes per-crop `plantsPerAcre`, so the card reports target population and coverage and full-stand nursery costs are now sized to the plant target.
- **F-07:** `plant_transplants` requires a destination `fieldId`/`field_id`, accepts optional `zoneId`/`zone_id` and `replant`, auto-replants failed stands, and `useTransplantBatch` allows failed/replantRecommended stands.
- **F-08:** observation basis text now states the preview is the same estimate banked at settlement.
