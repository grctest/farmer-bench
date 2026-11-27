# Findings and fixes — winter wheat

Overall verdict: **Not functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Ranked findings

### CR-02 — Critical: Year-offset harvest cannot be reached inside a 365-day run

Evidence: `winter_wheat.json:57` sets `year_offset: 1`; Jul 5-20 converts to run days ~551-566 via `cropCalendarWindow` (`crops.ts:246-258`), and observability explicitly publishes `requiresMultiYear: runDays.endDay > 365` plus `enablingTool: 'season --days 730'` (`observability.ts:1687-1701`). The clock rolls day 365 into `yearIndex+1/day 1` (`clock.ts:122-130`), so a 365-day season terminates before the harvest window. The work-order harvest-window gate only handles dry_bean/sugar_beet (`registry-work-order-harvest.ts:171-192`).

Fix: Require a 730-day horizon whenever a field carries a `year_offset=1` crop, and add a cross-year harvest-window gate that compares absolute days (`yearIndex*365 + day`) against the offset window.

Positive regression scenario: A 730-day fixed-seed run plants in autumn, vernalizes, harvests in year two and settles grain plus straw.

Negative regression scenario: A 365-day run ends at yearIndex 1/day 1 with a mature stand and no grain or straw sale; this is the current default horizon.

### CR-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags `winter-wheat` as `storage_sensitive` (catalog/data/crops/winter_wheat.json flags), but `isStorageSensitiveCrop` is a hard-coded literal `['dry_bean']` (`catalog/crops.ts:239-244`). `engine/drying.ts / engine/storage-logistics.ts / engine/market-system.ts:302-424` passes `false` for winter-wheat to `grainGradeAfterStorageDays` (`crop-quality.ts:1201,1227`, effective-days multiplier 1.5 at `:1862-1871`) and to `grainNightShrinkLoss` (`drying.ts:930-978`).

Fix: Derive `isStorageSensitiveCrop` from the catalog `flags` array (or extend the mirror with winter-wheat) so the published flag reaches Night rot and grade aging.

Positive regression scenario: A wet winter-wheat lot held 30 days regrades faster and earns less than a dry lot at the same sale path.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for a crop whose catalog has no such flag; the dry-bean path stays unchanged.

### CR-03 — Medium: Vernalization scales GDD rather than acting as a hard flowering gate

Evidence: `effectiveGddForDay` multiplies thermal GDD by the vernalization fraction (`phenology.ts:988-1014`); `agronomy.ts:703-724` passes accumulated chilling. A partially vernalized stand still accrues scaled GDD, so 'must not flower until satisfied' is not an absolute gate. Progress and `vernalizationSatisfied` are published (`observability.ts:890-927`).

Fix: Add an explicit `vernalizationSatisfied` precondition to the flowering stage transition, or document the scaling gate as the intended semantic.

Positive regression scenario: A stand with zero chilling hours accumulates zero GDD and cannot reach flowering.

Negative regression scenario: A warm-autumn stand with partial chilling still advances slowly; the observation discloses the unmet requirement.

### CR-08 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: catalog/data/crops/winter_wheat.json provenance block marks calendar/GDD/seeding/economics `estimate` or `fs25_reference` with `confidence: low`.

Fix: Keep the provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test that treats the ceiling or price as a calibrated measurement fails against the published metadata.

## Stale / absent symbols recorded

No stale symbol in the audited path; the `year_offset=1` and vernalization flags are live in the catalog and observability.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
