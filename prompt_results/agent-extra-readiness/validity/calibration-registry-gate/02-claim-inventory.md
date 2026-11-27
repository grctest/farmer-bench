# Stage 2 — Claim inventory

## Intended contract

`lat.md/engine-support.md#Rules and calibration:39-41` presents `CalibrationBand` as the claim registration surface. `scripts/calibration-report.ts#collectCalibrationClaims:166` and `#collectSourceRegisterClaims:248` are the inventory builders; the persona asks whether a `--seed 1` run collects claims.

## What works

- Inventory is real and substantial: the `--seed 1` combined-report probe collected **310 claims** — 308 `low`, 2 `medium`, 0 `high`, 309 `incomplete`. `bun scripts/calibration-report.ts --report-only` printed `bySource`, `byConfidence` and `metadataGaps`, so counts are observable in the public JSON report.
- Live caller chain: `scripts/calibration-report.ts#buildCalibrationRelease:1070-1073` spreads `collectCalibrationClaims(root)` and `collectSourceRegisterClaims()` into `claims`, then line 1074 calls `#buildCalibrationReport:174`. Test callers exist at `tests/unit/scripts/calibration-report.test.ts:30` and `tests/unit/engine/land-auctions-rent-renegotiation.test.ts:305`.

## What is broken or missing for an AI agent

- **Claims are not produced by a `--seed 1` run at all.** `collectCalibrationClaims(root)` walks `src/farmbench/catalog/data/**/*.json` and reads static `provenance` blocks (calibration-report.ts:170-243); `collectSourceRegisterClaims(records = SOURCE_REGISTER)` maps a static catalog register (248-263). Neither takes a seed, a `FarmState`, a run hash, or a catalog hash. The fixed-seed season probe produced `steps: 1460`, `finalHash: 718082a3…`, `navCents: 21175513`, but none of those values can enter the claim set.
- Consequently `buildCalibrationReport` / `calibrationReleaseGate` never see the season they are asked to release. A season that changes 1460 ticks of state cannot change the registry verdict; the two paths cannot be said to "agree on release status" for *that season* — only on static catalog metadata.
- Claims carry optional `testId`, `band`, `measuredDeviationPct`, `reviewer`, `edition`, `url`, `applicableRange` (`src/farmbench/engine/calibration-registry.ts#CalibrationClaim:16-37`), yet 309/310 are `incomplete` and the report records the gaps (`missingEdition`, `missingUrl`, `missingTest`, `missingReviewer`) without any path that fills them.

## How to fix

1. Bind the inventory to run provenance: add `catalogHash` and `seed` to `CalibrationClaim`, pass them from `buildCalibrationRelease` (which can receive a `FarmRun`/catalog hash), and include them in `CalibrationReport`.
2. Add a run-derived claim source (e.g., observed planted/harvested acreage vs catalog ceilings) so a `--seed 1` season changes at least one claim; keep catalog-provenance claims as a separate `source` bucket.
3. Add a regression test that two different catalog hashes / seeds yield different report digests, preventing a static inventory from masquerading as a season gate.
