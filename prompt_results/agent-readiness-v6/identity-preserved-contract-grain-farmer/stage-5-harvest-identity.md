# Stage 5 - Harvest and identity

Verdict: **Fully functional**.

Goal: harvest a mature, trafficable field; persist measured identity evidence with `record_isolation` and `sample_lot`; file cleanout/off-type/malting rows; verify saved-trait blocks, state-derived gates, lot/field provenance and ignored caller labels/hours.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Harvest | `harvest_field` (`field-work.ts`), phase `'*'`; work window and trafficability gates | source-verified |
| Isolation | `record_isolation` (`markets-specialty.ts:698`), `M/A/E`; `IP_ISOLATION_REQUIRED_M` 50 | source-verified |
| Sampling | `sample_lot` (`:625`), `M/A/E`; measured off-type share persisted on the lot | source-verified |
| Documents | `file_specialty_document` (`:560`) for cleanout/off-type/malting rows | source-verified |
| Identity gates | `specialtyIdentityGates` (`specialty-contracts.ts:1190`) - cleanout evidence, isolation distance and sampled off-type are an AND gate | source-verified |
| Saved trait seed | `stewardshipAudit` (`:396`) blocks and fines | source-verified |
| Caller labels | pass labels/hours are not trusted; `cleanoutEvidenceStatus` (`:265`) requires real evidence | source-verified |
| Provenance | lot carries field, crop, variety, programme and harvest summary | source-verified |

## Gate Results

All applicable gates pass: identity evidence is persisted measurement, and a caller cannot assert compliance.

No findings at this stage.
