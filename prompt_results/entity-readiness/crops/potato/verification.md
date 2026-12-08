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

## Enhancement pass

Re-verified against the current tree (source-only; no runtime probe):

- `PT-01`: read `tools/registry/storage.ts:2200-2500` and `engine/crop-quality.ts:100-400`; the `curingDays` default and the 10-30 validation are unchanged.
- `PT-02`: read `engine/crop-quality.ts:1140-1600`; no cure-elapsed state or cure clock exists, and `curingDays` has only the clamp-default, result and invariant uses.
- `PT-03`: read `tools/registry/markets-specialty.ts:1540-1639` and `engine/crop-quality.ts:2350-2489`; the outlet matrix is still advisory-only.
- `PT-04`: read `catalog/data/crops/potato.json` and `engine/bees.ts:620-657`; potato is still absent from `CROP_POLLINATION`.
- `PT-05`: read `engine/crop-quality.ts:354-400`; the averaged/clamped holding window is unchanged (11 days for potato).
- `PT-06`: read `tools/registry/community.ts:460-540`; the bushel-only guard is at `:513-519`.
- New: traced the zoned plant/harvest path (`engine/crop-zone-commit.ts:220-580`, `engine/crop-zones.ts:466-573`, `:985-1164`) and `tools/registry/storage.ts:2302-2325`; a zoned potato lot is bushel-denominated, grain-graded and has no root quality record (`NEW-01`).

Queries used: grep for `store_root_crop`, `INVALID_CLAMP_HOLD_DAYS`, `clampHoldDays`, `potatoCureOutcome`, `rootHoldingDays`, `POTATO_GRADE_OUTLET_ROWS`, `potatoGradeAdvisory`, `curingDays`, `CROP_POLLINATION`, `CONTRACT_DISCOUNTED_CROPS`, `CONTRACT_SALE_STRICT_CROPS`, `PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS`, `REPLANT_TRIGGERS`, `NON_RMA_FINAL_PLANTING_DAYS`, `SPECIALTY_CROP_IDS`, `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C`.

Evidence classes in this pass: source-verified for every disposition; committed-artifact for the catalog rows; runtime-probed: none. Not re-verified: any numeric runtime outcome (GDD accrual, gate firing, cash movement) - runtime not re-probed.
