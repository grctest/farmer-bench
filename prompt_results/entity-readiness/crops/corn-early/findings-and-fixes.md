# Findings and fixes — corn early hybrid

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Ranked findings

### CE-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags `corn_early` as `storage_sensitive` (`src/farmbench/catalog/data/crops/corn_early.json:72`), but `STORAGE_SENSITIVE_CROP_IDS=['dry_bean']` (`src/farmbench/catalog/crops.ts:242-246`); `grainGradeAfterStorageDays` (`crop-quality.ts:1863-1872`) never applies the 1.5× effective-days multiplier. **source-verified**.

Fix: Derive the flag mirror from catalog `flags` or add `corn_early` to the literal so inherited corn spoilage reaches grade aging.

Positive regression scenario: A wet early-corn lot held 30 days regrades faster and earns less than a dry lot.

Negative regression scenario: A caller cannot claim storage-sensitive spoilage for an unflagged crop.

### CE-02 — Medium: Early hybrid inherits full-season corn planting slopes instead of its own earlier optimum

Evidence: `PLANTING_SLOPES` has no `corn_early` key; `TIMING_CROP_ALIASES.corn_early='corn'` (`src/farmbench/engine/timing-curves.ts:183-185`) sends it to optimum day 121 with 0.004/0.009 per day (`:37-42`). The catalog optimum is Apr 15-May 5 (midpoint ~day 115). **source-verified**.

Fix: Add a distinct `corn_early` row to `PLANTING_SLOPES` at the catalog optimum midpoint with a steeper late penalty; keep the alias only for genuinely shared curves.

Positive regression scenario: Planting at the catalog optimum yields the highest factor for the hybrid, not for full-season corn.

Negative regression scenario: Planting 10 days late is penalised more than 10 days early for `corn_early`.

### CE-03 — Medium: Provisional RMA profile contradicts the prompt's 'explicitly non-RMA' claim

Evidence: `RMA_CROP_PROFILES.corn_early` exists with `finalPlantingDay:155`, APH 187.2 and prevented-planting factor 0.55 (`src/farmbench/engine/calibrated-finance.ts:148-160`); `FINAL_PLANTING_DAYS` merges RMA profiles (`timing-curves.ts:931-940`), so coverage is available. **source-verified**.

Fix: Update the design/prompt text to say 'provisional RMA alias profile' rather than 'explicitly non-RMA', or remove the alias if non-RMA is intended.

Positive regression scenario: A timely prevented-planting claim on `corn_early` resolves against day 155.

Negative regression scenario: Planting after day 155 yields `void_uninsured` unless overridden (`timing-curves.ts:969-979`).

### CE-04 — Low: -8-day maturity claim is a catalog GDD delta, not a variety RM-day field

Evidence: `corn_early_95rm.relativeMaturityDays=92` vs `corn-95rm=95` (a -3-day delta); catalog GDD 1250 vs 1425 (-175), and variety GDD 1150 vs 1250 (`src/farmbench/engine/varieties.ts:31-51`). Yield 0.96, disease 0.55 and cost 9408/9800 (-4%) are present. **source-verified**.

Fix: Publish the maturity advantage as the 175 C-day catalog delta (and the -3 RM-day variety delta), or add a dedicated `maturityDaysEarlier:8` field.

Positive regression scenario: `get_crop_guide` reports both the GDD delta and the variety RM delta without conflating them.

Negative regression scenario: A test asserting `relativeMaturityDays` is 87 for the hybrid fails against current data.

### CE-05 — Low: Published magnitudes carry `confidence: low` provenance

Evidence: `src/farmbench/catalog/data/crops/corn_early.json:73-102` marks calendar/GDD/seeding/economics as estimate or fs25_reference with `confidence: low`. **source-verified**.

Fix: Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

Positive regression scenario: `get_crop_guide` returns the provenance band alongside the number.

Negative regression scenario: A test that treats the ceiling or price as calibrated fails against the published metadata.

## Now-fixed / resolved items (verified against current source)

- The grain-handling profile alias to `corn` is **live and complete** (`postharvest.ts:167`, `crop-completion.ts:374,425`); there is no missing-profile default.
- `MULCH_BONUS_CROPS` includes `corn_early` and is consumed (`timing-curves.ts:1074`, `crop-completion.ts:894`) — earlier caution resolved.
- Every outlet calls `settledLotPriceCents`; caller-controlled pricing is **fixed**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
