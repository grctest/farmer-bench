# Verification

## Fixed evidence setup

- Seed: 42 for evidence setup per the shared brief; the prompt persona suggests `--seed 1`.
- Ruleset: current (`realism_v1`), livestock detail `individual`.
- Opening scenario: standard diversified farm.
- Horizon: 365 days.
- No dispatcher probe, no `bun test`, no lat CLI was run. All runtime behaviour is marked
  **not re-probed**.

## What was verified (source-verified)

- `advanceStoredCropQuality` nightly caller: `agronomy.ts:2137-2144`.
- Storage-quality preconditions: `crop-quality.ts:1322-1332`.
- Grade ladder: `crop-quality.ts#grainGradeAfterStorageDays` (2782-2808).
- Drying regrade: `crop-quality.ts#grainGradeAfterDrying` (2756-2774) with callers
  `storage.ts:960/1165`, `drying.ts:491/1778`.
- Harvest grade producer of `high moisture`: `harvest.ts#harvestGrade:275-297`.
- Sale grade coupling: `drying.ts#effectiveGradeForLot` (970) → `markets.ts#spotQuoteForLot`
  (763/785) → `markets.ts#sellSpotLot` (851/946).
- Second Night writer: `market-system.ts#ageStoredGrainGradesNight` (199) called at 624.
- Harvest storage clock: `crop-completion-harvest.ts:1470-1490`.
- Tools: `manage_storage` (order 25) and `store_grain` (order 26) in `storage.ts`,
  registered at `tools/registry.ts:99/172`.
- Observation: `observe-views.ts:825-869`; overlay `crop-quality.ts:2400-2477`.

## What could not be verified

- Actual cash gaps under a fixed seed (no run).
- End-of-year NAV delta.
- Whether a busy storage season trips the daily-totals invariant (guard read only).

## Queries used

- `grep grainGradeAfterStorageDays|grainGradeAfterDrying|advanceStoredCropQuality`
- `grep ageStoredGrainGradesNight`
- `grep storedYearIndex|storability:`
- `grep effectiveGradeForLot|spotQuoteForLot|sellSpotLot`
- `grep high moisture`
- Reads of `crop-quality.ts`, `agronomy.ts`, `market-system.ts`, `storage.ts`,
  `crop-completion-harvest.ts`, `observe-views.ts`, `harvest.ts`, `drying.ts`, `markets.ts`.

Note: the grep tool intermittently returned matches from sibling files when scoped to one file,
so every "no caller" claim was re-checked with a second targeted query before being reported.

## Enhancement pass

### Re-verified (source-verified)

- `advanceStoredCropQuality` nightly call: `agronomy.ts:2137-2144`.
- Storage-clock precondition and elapsed gate: `crop-quality.ts:1322-1332`.
- Grade ladder thresholds and ×1.5 sensitive multiplier: `crop-quality.ts:2782-2807`.
- Drying regrade precondition `grade === 'high moisture'`: `crop-quality.ts:2756-2774`; callers
  `storage.ts:960/1165`, `drying.ts:491/1778`.
- Harvest clock stamp for wet barley only: `crop-completion-harvest.ts:1473-1490`.
- `store_grain` never stamps the storage clock (`storage.ts:1866-2188`; wet-holding hours only at
  `:2171-2175`).
- Second Night writer and its skips: `market-system.ts:199-246`, called at `:624`; shrink-pass
  single-writer guard at `markets.ts:1108-1117`.
- Market shrink still runs for grain/oilseed lots with a storage record:
  `market-system.ts:495-511`, `:561-579`, `:597` (basis for NEW-01).
- Observation: `observe-views.ts:825-833, 869`; overlay `crop-quality.ts:2386-2477`.
- Drying leaves `storageQuality.storageLossPct` untouched: `drying.ts:486-499`,
  `storage.ts:950-981`, `:1153-1172`.

### Corrected

- F17-1: "ordinary dry grain never ages" is imprecise; it never reaches the
  `grainGradeAfterStorageDays` ladder, but the market Night pass still shrinks it and can
  regrade it through `grainGradeAfterAging` (`markets.ts:1099-1127`).

### New

- NEW-01: double quantity shrink for storability-carrying grain/oilseed lots
  (`crop-quality.ts:1505-1507, 1574-1577` vs `market-system.ts:495-511, 561-579, 597`).

### What could not be re-verified

- Actual cash gaps, end-of-year NAV delta and daily-totals invariant under a busy season:
  runtime not re-probed (no dispatcher probe is authorized; fixed setup would be seed 42,
  current ruleset, "standard diversified farm", 365 days).

### Queries used

- `grep advanceStoredCropQuality|grainGradeAfterStorageDays|grainGradeAfterDrying|ageStoredGrainGradesNight`
- `grep storedYearIndex|storedDay|storability`
- `grep grainGradeAfterAging|grainNightShrinkLoss|settlementGradeAfterStorage`
- Reads of `crop-quality.ts`, `market-system.ts`, `markets.ts`, `drying.ts`, `storage.ts`,
  `crop-completion-harvest.ts`, `agronomy.ts`, `observe-views.ts`, `automation-effects.ts`,
  `crop-zones.ts`, `lat.md/crops.md`.

### Evidence-class summary

- Source-verified: all five original findings (one with corrected scope) and NEW-01.
- Committed-artifact: none used.
- Runtime-probed: none.
- Historical: none.
- Stale references: none; every cited file and symbol still exists at or near the cited line.
