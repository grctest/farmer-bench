# Barley (`barley`) — verification

## Method

Source-first read of the current tree. I read the barley catalog JSON, the shared crop engine modules, the malting/protein/settlement chain and the registry handlers, then followed each named helper to its production caller by grep. `lat.md` was read as design intent only; source was treated as truth. No prior audit established status.

## Fixed frame

- Seed: `farmbench` (engine default), default ruleset/catalog, default opening scenario, 365-day four-phase horizon.
- No runtime was executed.

## Evidence classes used

- **source-verified** — read directly from current TypeScript/JSON.
- **committed-artifact** — catalog data committed in the repo.
- **historical** — prior notes/plans referenced but not used for status.
- **runtime-probed** — none.

## Sources read

- `src/farmbench/catalog/data/crops/barley.json`, `grain-handling.json`, `products/seed.json`
- `src/farmbench/catalog/schemas.ts`, `seed-populations.ts`, `core/units.ts`
- `src/farmbench/engine/timing-curves.ts`, `yield.ts`, `phenology.ts`, `crop-quality.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`
- `src/farmbench/engine/harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`
- `src/farmbench/engine/market-sale-paths.ts`, `elevator.ts`, `grade-discounts.ts`, `specialty-contracts.ts`
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`
- `src/farmbench/tools/registry/observability.ts`, `markets-specialty.ts`, `logistics.ts`, `quotes.ts`
- `lat.md/crops.md`, `crop-operations.md`, `weather.md`, `nutrient-herd-detail.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md` (intent only).

## Unverified claims / uncertainty

- Exact line numbers are cited only where directly observed; otherwise the symbol is named.
- Whether humidity/leaf-wetness hours drive a Fusarium spray gate (rather than only a harvest DON stamp) was not confirmed.
- Whether `get_field_status` publishes a projected heading date for barley was not confirmed.
- Whether every outlet applies identical freight/shrink was inferred from the shared settlement authority, not exhaustively enumerated.
- Economic viability is not established.

## Probes not performed

- `bun test` / full check chain: not run (explicitly excluded).
- Live model provider: not run.
- Fixed-seed 365-day dispatcher probe: not authorised, so not run.
- Second-season repeat: not run.

## Prior items checked

- The prompt's "resolved, do not re-report" items were treated as closed unless current source shows a regression: `waterStressKyDiagnostics` exported and consumed; `settledLotPriceCents` is the sale authority; `MULCH_BONUS_CROPS` includes barley; nitrogen-driven protein is wired from `barleyProteinPctFromNitrogen` into `maltingBarleyQuality`. No regression was found for those specific claims. B-01/B-02/B-03 are about *when and from what* the malting inputs are taken, not about the wiring being absent.

## Enhancement pass

Source-only re-verification; no runtime probe (probe context if ever authorised: seed 42, current ruleset, opening "standard diversified farm", horizon 365 days). Runtime not re-probed.

Re-verified (source-verified):

- B-01: `crop-completion-harvest.ts:754-788` still grades malting on `harvestMoisturePct` (`:775`); `crop-quality.ts:1923-1924` rejects >13.5%; `grainGradeAfterDrying` (`:2756-2769`) still only upgrades `'high moisture'`. Fix tightened: promote at settlement from persisted lot moisture, not from a harvest-time target.
- B-02: `crop-completion-harvest.ts:754-758` still uses `resolvedSeedGerminationPct(harvestSeedLot, ...)`; `crop-completion.ts:380` unchanged.
- B-03: `crop-operations.ts:567-625` still records protein only on a barley N pass (`:574`, `:607`); feed fallback at `crop-completion-harvest.ts:784-788`.
- B-04: `crop-quality.ts:2698-2749` still derives `minTestWeightLbPerBu = base − 2` for single-value bands; `grain-handling.json:111` is 48/48 for barley. Fix must be scoped to all single-value-band crops (corn/soybean/wheat/oats/barley).
- B-06: `drying.ts:1460-1486` - `MAX_DRYING_AIR_TEMP_C = 60`, `maxDryingAirTempCForCrop` special-cases only `dry_bean` (35 °C); the 43 °C malting-barley note is at `grain-handling.json:113`.

Invalidated:

- B-05: `get_crop_guide` now returns `finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id)` for every crop (`observability.ts:1780-1787`), so the day-125 barley deadline is published. The sorghum-only branch at `:1673-1675` is inside the nested `window` object, not the guide-level field. Updated in `findings-and-fixes.md`, `README.md`, `stage-01`, `stage-06`.

Could not be settled from source: economic viability (still needs a fixed-seed run).

Grep/read queries used: `maltingBarleyQuality`, `harvestMoisturePct`, `grainGradeAfterDrying`, `resolvedSeedGerminationPct`, `proteinInputs`, `barleyProteinPctFromNitrogen`, `grainTestWeightBand`, `finalPlantingDay`, `FINAL_PLANTING_DAYS`, `MAX_DRYING_AIR_TEMP_C`, `maxDryingAirTempCForCrop`.

Evidence-class summary: source-verified for every re-checked finding; committed-artifact for catalog JSON; runtime-probed: none; historical: none used for status.
