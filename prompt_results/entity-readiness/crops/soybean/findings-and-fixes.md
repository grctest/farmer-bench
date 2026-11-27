# Findings and fixes — soybean

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Ranked findings

### CR-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags `soybean` as `storage_sensitive` (catalog/data/crops/soybean.json flags), but `isStorageSensitiveCrop` is a hard-coded literal `['dry_bean']` (`catalog/crops.ts:239-244`). `engine/drying.ts / engine/storage-logistics.ts / engine/market-system.ts:302-424` passes `false` for soybean to `grainGradeAfterStorageDays` (`crop-quality.ts:1201,1227`, effective-days multiplier 1.5 at `:1862-1871`) and to `grainNightShrinkLoss` (`drying.ts:930-978`).

Fix: Derive `isStorageSensitiveCrop` from the catalog `flags` array (or extend the mirror with soybean) so the published flag reaches Night rot and grade aging.

Positive regression scenario: A wet soybean lot held 30 days regrades faster and earns less than a dry lot at the same sale path.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for a crop whose catalog has no such flag; the dry-bean path stays unchanged.

### CR-08 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: catalog/data/crops/soybean.json provenance block marks calendar/GDD/seeding/economics `estimate` or `fs25_reference` with `confidence: low`.

Fix: Keep the provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test that treats the ceiling or price as a calibrated measurement fails against the published metadata.

## Stale / absent symbols recorded

No stale symbol; the prompt's `MULCH_BONUS_CROPS` caution is resolved: soybean is included (`timing-curves.ts:1072`) and consumed at `crop-completion.ts:894`.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
