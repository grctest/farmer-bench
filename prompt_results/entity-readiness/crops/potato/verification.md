# Potato verification

## Method

- Source-first audit of the current tree at `/workspace/farmer-bench`. The lat CLI was unavailable, so I used direct reads and ripgrep.
- Read the design docs (`lat.md/crops.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`, plus focused sections of `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `land-water.md`, `weather.md`, `state-model.md`, `invariants.md`), and root `README.md`/`CHANGELOG.md` as the implementation map.
- Verified every cited symbol against source: catalog row, timing curves, phenology, crop quality, storage tool, market sale paths, grade discounts, harvest completion, agronomy night pass, field history, scheduler carry-over.
- Followed each helper to a production caller. A helper with only test callers is reported as an observation, not a loop.

## Evidence classes used

- **source-verified** - read directly in current source.
- **committed-artifact** - catalog JSON / lat.md docs.
- **historical** - prior prompt notes; used only to avoid re-reporting resolved items.
- **runtime-probed** - none.

## Sources read (exact)

- `src/farmbench/catalog/data/crops/potato.json`
- `src/farmbench/catalog/data/grain-handling.json` (potato profile)
- `src/farmbench/catalog/data/equipment.json` (potato_planter_4row, potato_harvester_2row)
- `src/farmbench/catalog/crops.ts` (`SPECIALTY_CROP_IDS`), `catalog/seed-populations.ts`, `catalog/loader.ts`
- `src/farmbench/engine/crop-quality.ts`, `storage-logistics.ts`, `harvest.ts`, `market-sale-paths.ts`, `elevator.ts`, `timing-curves.ts`, `phenology.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `agronomy.ts`, `bees.ts`, `markets.ts`, `market-system.ts`, `pests.ts`, `field-history.ts`, `scheduler/carry-over.ts`
- `src/farmbench/tools/registry/storage.ts`, `observability.ts`, `market-channels.ts`, `markets-specialty.ts`, `community.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`

## Unverified claims

- Any numeric runtime behaviour (GDD accrual, gate firing, price actually moving cash) - not executed.
- Fahrenheit x1.8 conversion - documented, not executed.
- Replant rebinding seed/labour/machine - source path read, not executed.
- Harvest rejection rollback - source path read, not executed.

## Probes not performed (and why)

- `bun test` / full check chain - prohibited by the task.
- Live model-provider run - prohibited.
- Fixed-seed dispatcher probe - no explicit operator authorization.

## Prior items checked

- Crop-scoped machines + mandatory plow: confirmed live (do not re-report).
- `settledLotPriceCents` caller-price fix: confirmed (do not re-report).
- `waterStressKyDiagnostics` publication: confirmed; the live stress multiplier is `WATER_STRESS_KY`/`etDeficitYieldFactor`, and `waterStressFactor` remains advisory.
- `MULCH_BONUS_CROPS`: outside potato scope; not re-checked.
- Prior potato README claim "Fully functional technically; economic not established": revised to **Partially functional** because of PT-01/PT-02/PT-03.

## Uncertainty log

- `get_field_status` "drydown forecast": a predicted-harvest-moisture read exists (`w3-read-tools.ts#predictedHarvestMoistureFor`) but I did not find a single field named drydown forecast. Recorded as uncertainty, not a defect.
- Market quote unit for potato defaults to `bu` while lots are `cwt`; latent and not currently blocking (no channel declares a unit). Recorded under stage 01/10.
