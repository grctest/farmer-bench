# Stage 3 — Source register check

## Documented intent

`lat.md/catalog-domains.md#Registers and realism data`: `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` cites sources and `assertSourceRegister` rejects unsourced constants. `lat.md/provenance-integrity.md#Cross-linking` says catalog provenance is one bound field of a result.

## Live-caller trace (executed via grep over `src`, `scripts`, `tests`)

- `source-register.ts:40 SOURCE_REGISTER` — declared; the only production consumer is `validity/calibration.ts:1136` and `:1530` via `findSource` (`source-register.ts:1461`). Chain: `evaluateCalibrationBand` (`calibration.ts:1181`) → `assertCalibrationBand` (`:1120`) → `findSource(SOURCE_REGISTER, band.sourceId)` (`:1136`); second chain `bandSource` (`:1529`) → `findSource` (`:1530`) for report display.
- `source-register.ts:1449 assertSourceRegister` — **zero callers**. It delegates to `assertSourceRecord` (`:1412`), which validates format only.
- `source-register.ts:1321 REQUIRED_SOURCE_CONSTANT_IDS` — **zero callers**.
- `source-register.ts:1469 aggregateCoverage` — **zero callers**; `source-register.ts:1486 summarizeProvenance` — **zero callers**.

## Probe

Direct calls: `SOURCE_ROWS=87`, `REQUIRED_SOURCE_IDS=87`, `aggregateCoverage(...)` → `{required:87, covered:87, coveragePct:100, missing:[]}`, `assertSourceRegister(SOURCE_REGISTER)` → `PASS`, `summarizeProvenance(...)` → `{total:87, low:87, medium:0, high:0, withUrl:15, withRetrievalDate:15, withTolerance:85, withUnit:87}`.

## What works

- The register validates structurally and has full id coverage against its own required set.
- One narrow live path does consult it: calibration bands cannot name an unregistered `sourceId` (`calibration.ts:1136`), and reports render the cited row (`:1530`).

## What is broken or missing

- **The rejecting function is never invoked.** No load, tool call, or publication step calls `assertSourceRegister`; the docs' "rejects unsourced constants" is false at runtime.
- Coverage is 100% only against a static `REQUIRED_SOURCE_CONSTANT_IDS` list that nothing uses; a new untagged constant is not in the list and is therefore invisible.
- 72 of 87 rows have `url: null` and `retrievedAtIso: null` with `confidence:'low'`, so the register cannot support a "verified source" claim without strengthening `assertSourceRecord` (`:1412`).

## Fix

Call `assertSourceRegister(SOURCE_REGISTER)` and `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` from `loader.ts:286 buildCatalogBundle`; require URL + retrieval date + non-low confidence in `assertSourceRecord` for required ids; add the digest to `ValidityEvidence` (`validity/gates.ts:148`).
