# Stage 7 - Release attempt

Run `scripts/calibration-report.ts#buildCalibrationRelease` under the conflict; does the artifact fail closed, or does the weaker path win?

## Trace

- Conflict A: registry blocks, band passes -> `catalogGate.ok` false -> aggregate `ok` false (`:1351-1361`) -> `runCalibrationReport` exits 1 (`:1442-1448`) unless `--report-only`.
- Conflict B: band blocks, registry passes -> `acceptanceGate.ok` false -> same aggregate failure.
- Conflict C: both block -> failure.

So inside `buildCalibrationRelease` the *stronger* (blocking) path wins; a conflict cannot produce `ok: true`.

## What works

The AND in `:1351-1361` is the correct fail-closed composition, and the release workflow stops on the nonzero exit (`scripts/release.ts:129-139`).

## What is broken or missing for an agent

1. **`--report-only` defeats the fail-closed exit** while still writing the evidence file (`scripts/calibration-report.ts:1387-1408,1442-1448`).
2. **The artifact does not carry the combined verdict.** The `--evidence-out` JSON contains `metrics`, `documented`, `accepted`, `rejected` and `acceptanceGate`, but not `catalogGate`, `ok`, or the registry blockers; a consumer cannot tell the release was blocked.
3. **The later publication command re-decides from the metrics alone** (`src/farmbench/validity/publish-gate.ts:62-80`), so the careful AND is not carried forward.

## How to fix

- Write `{ v8: { metrics, acceptanceGate, registryGate, agreement, ok } }` and have `parseCalibrationEvidence` require `ok: true`.
- Drop `--report-only` from any evidence-producing invocation.

## Evidence class

Source-verified. Runtime not re-probed.
