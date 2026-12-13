# Stage 3 - Registry report

Trace building the calibration report from claims; is a release verdict produced?

## Trace

`buildCalibrationReport` (`src/farmbench/engine/calibration-registry.ts:175-224`):

- `summarizeCalibrationClaims` (`:158-173`) counts low/medium/high and `incomplete` (`calibrationClaimComplete`, `:111-120`).
- Per claim, `claimBlockers` (`:122-156`) emits `missing-id`, `missing-source`, `estimate-source`, `low-confidence`, and `out-of-band` when `band.tolerancePct` and `measuredDeviationPct` are both present and exceeded (`:132-142`).
- `status` is `blocked` when any blocker exists, else `provisional` if any medium-confidence claim exists, else `verified` (`:205-212`).
- `publishable` is `status === 'verified' || status === 'provisional'` (`:214`).

`calibrationReleaseGate` (`:226-262`) returns `ok: true` when the report is publishable, can accept a low-confidence block with `acceptProvisional`, and otherwise returns `blocked`.

## What works

- A release verdict is produced and consumed: `scripts/calibration-report.ts:1290-1292` puts `catalogGate.ok` into the aggregate `ok` (`:1351-1361`).
- Hard blockers cannot be provisionally accepted (`:242-259`).
- Estimate sources and low confidence block.

## What is broken or missing for an agent

1. **Metadata gaps never block.** `metadataGaps` counts missing edition/url/range/test/reviewer (`:194-204`) and is never consulted by `status`, `publishable` or `calibrationReleaseGate`.
2. **Out-of-band is only checked when the claim carries its own band, tolerance and measured deviation**; a claim without them is never compared to any band.
3. **`provisional` is auto-publishable**: `calibrationReleaseGate` returns ok for a `provisional` report without `acceptProvisional` (`:231-239`); the explicit-acceptance option only applies once the report is already blocked. The documented "operator explicitly accepts a provisional report" is therefore not what happens for medium-confidence reports.
4. **No cross-check against the band report** (stage 5).

## How to fix

- Fold metadata gaps into blockers (or remove them from the report).
- Require a claim's band to be a `CALIBRATION_BANDS` entry (by source id) and always compute deviation against it.
- Require explicit acceptance for `provisional`, or rename the status to `verified-with-medium`.

## Evidence class

Source-verified. Runtime not re-probed.
