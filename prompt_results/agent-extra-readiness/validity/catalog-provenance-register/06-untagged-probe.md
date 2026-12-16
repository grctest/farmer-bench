# Stage 6 - Untagged probe

## Probe

Inject an untagged price constant (in a scratch copy) - i.e. add a catalog price with no matching `SOURCE_REGISTER` row and no `PROVISIONAL_REGISTER` row - and ask whether anything blocks it from reaching a run.

## Trace (source-verified)

1. `loadCatalogBundle` → `buildCatalogBundle`: `assertSourceRegister` validates existing rows only; `aggregateCoverage` only checks `REQUIRED_SOURCE_CONSTANT_IDS`. A new, non-required constant is not in that list, so nothing throws (loader.ts:357-367).
2. No provisional assertion runs (stage 4).
3. The run proceeds; `get_observation`'s provenance gap report lists per-crop estimate/low fields only if opted in, and `provenanceGapReport` excludes documented operator rows.
4. `scripts/calibration-report.ts#buildCalibrationRelease` calls `summarizeCalibrationSourceCoverage(CALIBRATION_BANDS, REQUIRED_SOURCE_CONSTANT_IDS, ...)` and `assertProvisionalCoverage(PROVISIONAL_REGISTER, low-confidence source ids)`. If the injected constant is not a required source id and not a low-confidence source row, even the calibration report may not flag it - it would need a calibration band or exclusion to be noticed.

## Verdict

The registers do **not** block an untagged constant from reaching a run. Only constants that are already enumerated in a required list are policed. The docs' fail-closed claim holds for the enumerated set, not for new constants.
