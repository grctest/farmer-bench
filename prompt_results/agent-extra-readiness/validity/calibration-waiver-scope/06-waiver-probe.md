# Stage 6 - Waiver probe

Attach an out-of-range and a wrong-sourceVersion review; does the band still pass?

## Static probe results

| Probe | Path | Result |
|---|---|---|
| Out-of-range review (`observed` outside `[observedMin, observedMax]`) | `deviationReviewFor`, `calibration.ts:1591-1601` | Review not returned -> `calibrationAcceptanceGate` blocks (`:1435-1441`) - **band stays red** |
| Wrong `sourceVersion` (not `packet-v1`) | `calibration.ts:1586-1590` | Review not returned - **band stays red** |
| Expired relative to `asOf` | `calibration.ts:1602-1604` | Review not returned - **band stays red** |
| Expired relative to the real date but not `2026-11-14` | same, with default `asOf` | Review returned - **band stays green** (finding) |
| Review with no `observedMin`/`observedMax` | `:1591-1601` skips the checks | Any observation matches - **band stays green** |
| Review with no `expiresOn` | `:1602-1604` skips the check | Never expires - **band stays green** |
| Hand-written V8 metric `{withinBand:false, waived:true}` | `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (`:536-562`) -> `src/farmbench/validity/gates.ts#evaluateCalibration` (`:906-927`) | Passes V8 with no review lookup at all - **band stays green** |

## What works

The three documented probes (out-of-range, wrong version, expired before the comparison date) are all rejected by the review lookup, and a `reject` decision blocks.

## What is broken or missing for an agent

1. The V8 path trusts `waived: true`; the entire scope check is bypassed by the public `farmbench validity <evidence.json>` command (`src/farmbench/cli.ts:273-307` -> `src/farmbench/validity/publish-gate.ts:62-71`).
2. Absent scope fields are treated as unlimited scope.
3. Expiry is only checked against a frozen date.

## How to fix

- Validate `waived` metrics in `parseCalibrationEvidence` against `CALIBRATION_DEVIATION_REVIEWS` (band id, source id, range, version, expiry) or against an acceptance-gate result carried in the evidence file.
- Require scope fields for accept reviews.

## Evidence class

Source-verified static probe. Runtime not re-probed.
