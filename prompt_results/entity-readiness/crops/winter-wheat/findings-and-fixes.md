# Findings and fixes — winter wheat

Overall verdict: **Not functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### WW-01 — Critical: Year-offset harvest cannot be reached inside a 365-day run

Evidence: `src/farmbench/catalog/data/crops/winter_wheat.json:57` sets `year_offset:1`; Jul 5-20 converts to run days ~551-566 via `cropCalendarWindow` (`src/farmbench/catalog/crops.ts:250-262`), and observability publishes `requiresMultiYear: runDays.endDay > 365` plus `enablingTool:'season --days 730'` (`src/farmbench/tools/registry/observability.ts:1693-1707`). The clock rolls day 365 into `yearIndex+1/day 1` (`src/farmbench/engine/clock.ts:122-130`), so a 365-day season terminates before the harvest window; the harvest-window work-order gate covers only dry_bean/sugar_beet (`src/farmbench/tools/registry-work-order-harvest.ts:171-192`). **source-verified**; a source-derived impossibility, not a runtime probe.

Fix: Require a 730-day horizon whenever a field carries a `year_offset=1` crop, and add a cross-year harvest-window gate comparing absolute days (`yearIndex*365 + day`) to the offset window.

Positive regression scenario: A 730-day fixed-seed run plants in autumn, vernalizes, harvests in year two and settles grain plus straw.

Negative regression scenario: A 365-day run ends at yearIndex 1/day 1 with a mature stand and no grain or straw sale (current default horizon).

### WW-02 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags winter wheat as `storage_sensitive` (`src/farmbench/catalog/data/crops/winter_wheat.json:72`), but `STORAGE_SENSITIVE_CROP_IDS=['dry_bean']` (`src/farmbench/catalog/crops.ts:242-246`); `grainGradeAfterStorageDays` (`crop-quality.ts:1863-1872`) never applies the 1.5x effective-days multiplier. **source-verified**.

Fix: Derive the mirror from catalog `flags` or add `winter_wheat` to the literal so Night rot and grade aging price the published fragility.

Positive regression scenario: A wet winter-wheat lot held 30 days regrades faster and earns less than a dry lot.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for an unflagged crop.

### WW-03 — Medium: Vernalization scales GDD rather than acting as a hard flowering gate

Evidence: `src/farmbench/engine/phenology.ts#effectiveGddForDay:988-1015` multiplies thermal GDD by the vernalization fraction; `src/farmbench/engine/agronomy.ts` passes accumulated chilling. A partially vernalized stand still accrues scaled GDD, so 'must not flower until satisfied' is not absolute. Progress and `vernalizationSatisfied` are published (`observability.ts:896-934`). **source-verified**.

Fix: Add an explicit `vernalizationSatisfied` precondition to the flowering stage transition, or document the scaling gate as the intended semantic.

Positive regression scenario: A stand with zero chilling hours accumulates zero GDD and cannot reach flowering.

Negative regression scenario: A warm-autumn stand with partial chilling still advances slowly; the observation discloses the unmet requirement.

### WW-04 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: `src/farmbench/catalog/data/crops/winter_wheat.json:73-102` marks calendar/GDD/seeding/economics as estimate or fs25_reference with `confidence: low`. **source-verified**.

Fix: Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test treating 80 bu/ac or 600¢ as calibrated fails against the metadata.

## Now-fixed / resolved items (verified against current source)

- The prompt's `MULCH_BONUS_CROPS` caution is **resolved**: corn, corn_early, soybean and winter_wheat are in the set (`timing-curves.ts:1066-1075`) and it is consumed at `crop-completion.ts:894`.
- Earlier caller-controlled sale pricing is **fixed**: every outlet calls `settledLotPriceCents` (`market-sale-paths.ts:205`).
- Proposed-order seed charging with no bound machine/operator is **fixed**: `maybeActivateCropWorkOrder` binds or queues and `isBoundWorkOrder` gates seed consumption.
- `vernalizationProgress`/`vernalizationSatisfied` are published in `get_field_status` (`observability.ts:896-934`) — earlier missing-observation concern resolved.
- The cross-year harvest horizon is explicitly disclosed with an enabling tool (`observability.ts:1693-1707`) — discovery gap resolved, reachability gap not.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
