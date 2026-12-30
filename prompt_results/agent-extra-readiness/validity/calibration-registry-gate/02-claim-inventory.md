# 02 — Claim inventory

**Loop stage:** from a `--seed 1` run, are registry calibration claims actually collected?

## Short answer

No. "Claims" here are catalog provenance records read from disk, not run output. A `--seed 1` season never invokes either collector and never emits calibration claims.

## What actually collects claims

`scripts/calibration-report.ts#buildCalibrationRelease` (1319) builds the claim set as:

```ts
const claims = [
  ...collectCalibrationClaims(root),   // 318: walk src/farmbench/catalog/data/**/*.json
  ...collectSourceRegisterClaims(),    // 404: map SOURCE_REGISTER rows
];
```

Neither reads simulation state, a run, a seed, or an archive. `collectCalibrationClaims` walks every JSON file under `src/farmbench/catalog/data` and turns each object carrying a `provenance` block into a `CalibrationClaim`. `collectSourceRegisterClaims` maps `SOURCE_REGISTER` rows to claims.

## Live inventory (runtime probe)

| Collector | Claims |
|---|---|
| `collectCalibrationClaims()` | 260 |
| `collectSourceRegisterClaims()` | 97 |
| **Total** | **357** |

Confidence distribution: **354 low, 3 medium, 0 high**.

Field coverage:

| Field | Populated |
|---|---|
| `testId` | 94 (all from `SOURCE_REGISTER`) |
| `band` | **0** |
| `measuredDeviationPct` | **0** |
| `band` + `measuredDeviationPct` | **0** |

This matches the doc's framing: claims are an author-time inventory of catalog provenance, not a simulation output.

## Examples of live claims

- Catalog claim: `{"id":"animals/animals.json:$.animals[0]","source":"estimate","confidence":"low"}`
- Source-register claim: `{"id":"source-register:weather-annual-precipitation-mm","source":"noaa_ncei_normals","confidence":"low","unit":"mm/year","testId":"weather-annual-precipitation-band", ...}`

## Fixed-seed season probe

| Probe | Result |
|---|---|
| `bun run farmbench smoke --seed 1` | 4 phases, `stateHash e4f7b0d0…`, no calibration fields |
| `bun run farmbench season --provider mock --model mock --seed 1 --runs 1 --days 1 --data-dir /tmp/fb-data` | manifest keys `[schemaVersion, seasonId, generatedAt, attempts, archiveSeal]`; `"calibration"` absent from the manifest; attempt keys contain no calibration fields |

The season report path also references calibration only in a comment (`src/farmbench/season/reports.ts:506`: "Calibration runs feed V8 separately via `calibration:report --evidence-out`"), confirming the split is intentional.

## Verdict

**No claims are collected from a seed-1 run.** This is by design, but it means neither stage 2 nor stage 8 can be driven by the farmer persona. Note also that `CalibrationClaim.band`/`measuredDeviationPct` are never populated, so the registry's own out-of-band check (`claimBlockers`) never runs on live data (see [findings-and-fixes.md](findings-and-fixes.md) F-04).

## Evidence

- `source-verified`: `scripts/calibration-report.ts#collectCalibrationClaims` (318), `#collectSourceRegisterClaims` (404), `#buildCalibrationRelease` (1348–1351).
- `runtime-probed`: `/tmp/probe-calibration-registry-gate.ts` (claim counts, confidence histogram, field coverage).
- `season-probed`: smoke `--seed 1`; season `--days 1 --provider mock --seed 1` manifest inspection.
