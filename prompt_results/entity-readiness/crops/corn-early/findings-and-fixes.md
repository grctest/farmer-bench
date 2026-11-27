# Findings and fixes — corn early hybrid

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Ranked findings

### CR-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags `corn-early` as `storage_sensitive` (catalog/data/crops/corn_early.json flags), but `isStorageSensitiveCrop` is a hard-coded literal `['dry_bean']` (`catalog/crops.ts:239-244`). `engine/drying.ts / engine/storage-logistics.ts / engine/market-system.ts:302-424` passes `false` for corn-early to `grainGradeAfterStorageDays` (`crop-quality.ts:1201,1227`, effective-days multiplier 1.5 at `:1862-1871`) and to `grainNightShrinkLoss` (`drying.ts:930-978`).

Fix: Derive `isStorageSensitiveCrop` from the catalog `flags` array (or extend the mirror with corn-early) so the published flag reaches Night rot and grade aging.

Positive regression scenario: A wet corn-early lot held 30 days regrades faster and earns less than a dry lot at the same sale path.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for a crop whose catalog has no such flag; the dry-bean path stays unchanged.

### CR-04 — Medium: Early hybrid inherits full-season corn planting slopes instead of its own earlier optimum

Evidence: `PLANTING_SLOPES` has no `corn_early` key; the alias map at `timing-curves.ts:184` sends `corn_early` to `corn` (optimalDay 121, 0.004/0.009 per day, `timing-curves.ts:37-42`). The catalog optimum is Apr 15-May 5, an earlier midpoint than day 121.

Fix: Add a distinct `corn_early` row to `PLANTING_SLOPES` at the catalog optimum midpoint with a steeper late penalty; keep the alias only for genuinely shared curves.

Positive regression scenario: Planting at the catalog optimum yields the highest factor for the hybrid, not for full-season corn.

Negative regression scenario: Planting 10 days late is penalised more than 10 days early for `corn_early`.

### CR-05 — Medium: Early hybrid has a provisional RMA profile, contradicting the prompt's non-RMA claim

Evidence: `RMA_CROP_PROFILES.corn_early` exists with `finalPlantingDay: 155` and APH 187.2 (`calibrated-finance.ts:130,148-160`); `FINAL_PLANTING_DAYS` merges RMA profiles at `timing-curves.ts:931-940`, so prevented-planting coverage is available.

Fix: Update the prompt/design text to say 'provisional RMA alias profile' rather than 'explicitly non-RMA', or remove the alias if non-RMA is intended.

Positive regression scenario: A timely prevented-planting claim on `corn_early` resolves against day 155.

Negative regression scenario: Planting after day 155 yields `void_uninsured` unless overridden (`timing-curves.ts:969-979`).

### CR-08 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: catalog/data/crops/corn_early.json provenance block marks calendar/GDD/seeding/economics `estimate` or `fs25_reference` with `confidence: low`.

Fix: Keep the provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test that treats the ceiling or price as a calibrated measurement fails against the published metadata.

### CR-06 — Low: −8-day maturity claim is a catalog GDD delta, not a variety RM-day field

Evidence: `corn_early_95rm.relativeMaturityDays = 92` vs `corn-95rm = 95` (`varieties.ts:31-51`), a −3-day delta; catalog GDD is 1250 vs 1425. Yield 0.96, disease 0.55 and seed cost 9408/9800 = −4% are present.

Fix: Publish the maturity advantage as the 175 °C-day catalog delta or add a dedicated `maturityDaysEarlier: 8` field.

Positive regression scenario: `get_crop_guide` reports both the GDD delta and the variety RM delta without conflating them.

Negative regression scenario: A test asserting `relativeMaturityDays` is 87 for the hybrid fails against current data.

## Stale / absent symbols recorded

`corn_early` has no own `PLANTING_SLOPES` row (`timing-curves.ts:184` aliases it to `corn`) and no own grain-handling profile (`postharvest.ts:167`, `crop-completion.ts:374,425` alias to `corn`). These are live aliases, not stale symbols, but they constrain the frost-escape claim.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
