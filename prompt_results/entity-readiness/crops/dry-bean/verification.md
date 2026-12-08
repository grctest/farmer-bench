# Dry-bean verification

## Method

Source-first audit. I read the audit prompt in full, then the relevant non-test `lat.md/**` design docs (crops, crop operations, land/water, weather, nutrients, scheduler, machinery/labour, marketing, events/markets, finance, tool catalog/domains/plumbing, invariants, state model) plus `README.md`/`CHANGELOG.md` where relevant, and re-derived each claim from the current `src/farmbench/**` tree with direct reads and `grep`/`glob`. Cached `lat.md/.cache` entries were not treated as truth. `lat` CLI / semantic search was unavailable.

I did not modify source, tests, catalogs, config or `lat.md`. I wrote only inside `prompt_results/entity-readiness/crops/dry-bean/`.

## Sources read (direct)

- `src/farmbench/catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/loader.ts`, `catalog/data/crops/dry_bean.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`
- `src/farmbench/engine/timing-curves.ts`, `phenology.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `nutrient-recommendations.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `harvest.ts`, `harvest-moisture.ts`, `market-sale-paths.ts`, `markets.ts`, `grade-discounts.ts`, `elevator.ts`, `drying.ts`, `storage-logistics.ts`, `market-system.ts`, `agronomy.ts`, `pests.ts`, `soil.ts`, `soil-grading.ts`, `application-constraints.ts`, `machinery.ts`, `machinery-system.ts`, `scheduler/machine-capability.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `observe-views-slices.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`
- `src/farmbench/tools/registry/observability.ts`, `registry/storage.ts`, `registry/infrastructure.ts`, `registry/logistics.ts`, `registry/market-channels.ts`, `registry/markets-tool-sell-spot.ts`, `registry-work-order-harvest.ts`, `registry-work-order-planting.ts`, `work-order-planning.ts`, `work-order-label-checks.ts`
- `tests/unit/entity-readiness/crops-dry-bean.test.ts` read as a committed artifact only (never run).

## Evidence classes used

- **source-verified** — read directly in the current source tree.
- **committed-artifact** — a checked-in test/catalog reference that may be dated; never proof of runtime.
- **historical** — low-confidence catalog provenance.
- **runtime-probed** — none.

## Unverified claims

- Every "Executed" gate: handlers were read but not invoked.
- Terminal-state reachability for a 365-day dry-bean run.
- Whether the committed dry-bean tests pass; the DB-02 assertions disagree with current source, so at least those would fail if run.
- Randomness-dependent outcomes (weather, hail, market, Sclerotinia) for any seed.

## Probes not performed

- No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe (no operator authorisation).
- No runtime probe of drying, storage, sale or Night ticks.
- No runtime success is claimed anywhere in this audit.

## Prior items checked (per prompt "Current implementation notes")

- **Advisory-only legacy stress helper:** `waterStressKyDiagnostics` exists and is consumed; for dry bean it returns a real Ky (`0.9`, or `1.15` at pod set), so this is genuinely live. Not re-reported.
- **Caller-controlled sale pricing:** verified `settledLotPriceCents` is the shared authority and spot rejects price-like args. Not re-reported.
- **`MULCH_BONUS_CROPS` / grain profile resolution:** the dry-bean grain profile resolves (`grainMoistureBandsForCrop`, `wetHoldingClockAtHarvest`). No regression. Not re-reported.
- **Cross-year/crop-scoped harvest-window gate:** the harvest window is enforced in `tools/registry-work-order-harvest.ts`; a dry-bean order at day 200 is refused with `OUTSIDE_HARVEST_WINDOW` (also asserted by the committed test at `crops-dry-bean.test.ts:452`). Not re-reported.
- **Rotation pathogen grouping:** `dry_bean` → `sclerotinia` host group with sunflower is live (`crop-quality.ts:1625-1630`). Not re-reported.

## Uncertainty log

- Line numbers are from the current tree and may drift; symbols are the stable citations.
- The DB-02 finding depends on the intended generic-vs-crop ceiling split: `MAX_DRYING_AIR_TEMP_C` is 60 while `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` is 35, and the committed test appears written against an earlier single-35 design. I report the contradiction rather than guessing which is intended.
- The `store_grain`/`dry_batch` pound rejection could be an intentional design choice (only bushel grain is bin-managed) rather than a bug. If so, dry bean should be documented as a sell-direct short-holding crop and the 35 °C/storage_sensitive machinery on its profile is misleading; either way the current pair of facts is inconsistent for a `storage_sensitive` grain-profile crop.

## Enhancement pass

**Re-verified (source-verified, current tree):** DB-01 (`storage.ts:821-832`; `drying.ts:467-469`), DB-02 (`storage.ts:897-911,950,1059`; `drying.ts:1467,1476,1482-1486,1530-1551`), DB-03 (`storage.ts:1919-1936`), DB-04 (`timing-curves.ts:522-580,592-605`), DB-05 (`timing-curves.ts:624-694`), DB-07 (`markets.json:30`; `logistics.ts:963-973`).

**Corrected:** DB-06 Medium -> Low. A dedicated `get_field_harvest_outlook` tool already publishes per-field predicted harvest moisture (`quotes.ts:1076-1135`); the original claim that the preview exists only for stored lots was wrong. The remaining gap is its absence from `get_field_status`.

**Invalidated:** none.

**New:** none (checked neighbours: pollination map, market channels, replant callers, dryer seam; nothing met the evidence standard without speculation).

**Could not be re-verified:** every executed/repeatable gate (no runtime, no dispatcher probe). The committed `tests/unit/entity-readiness/crops-dry-bean.test.ts:141-166` expectations (`MAX_DRYING_AIR_TEMP_C === 35`, `dry_batch` OK on a wet bean lot) contradict current source but were not run.

**Queries used:** `grep maxDryingAirTempCForCrop|effectiveDryingAirTempC|cropHeatDamageShare`, `grep predictedFloweringDay`, `grep projectedHarvestMoisture|estimateFieldHarvestMoisture|drydown`, direct reads of `dry_bean.json`, `grain-handling.json`, `storage.ts`, `drying.ts`, `timing-curves.ts`, `infrastructure.ts`, `observability.ts`, `quotes.ts`, `logistics.ts`, `markets.json`, `market-sale-paths.ts`, `crop-quality.ts`, and the committed dry-bean test.

**Evidence classes:** source-verified for re-checked claims; committed-artifact for catalog/test facts; no runtime-probed evidence. `lat` CLI was not run.
