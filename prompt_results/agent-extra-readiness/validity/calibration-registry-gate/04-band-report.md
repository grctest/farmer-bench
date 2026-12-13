# Stage 4 - Band report

Trace the band-acceptance path; does it produce an independent release verdict?

## Trace

- `evaluateCalibrationBands(CALIBRATION_BANDS, buildDefaultCalibrationObservations(root))` in `scripts/calibration-report.ts:1306-1309`.
- `calibrationAcceptanceGate(acceptanceResults)` (`:1310`) -> `{ok, status, reason, blockers, blockerRegistry, blockerReconciliation}` (`src/farmbench/validity/calibration.ts:1409-1470`).
- `calibrationEvidence(...)` (`:1311-1314`) -> V8 metrics plus accepted/rejected lists.

The acceptance gate is independent of the claim registry: it uses different band definitions, different observations (`buildDefaultCalibrationObservations`) and a different waiver mechanism (deviation reviews).

## What works

- It produces its own `ok` verdict, separate from the registry gate, and it is ANDed into the aggregate (`scripts/calibration-report.ts:1351-1361`).
- Missing observations and unit mismatches block; unreviewed deviations block (`src/farmbench/validity/calibration.ts:1435-1449`).
- Its blocker registry and reconciliation are machine-readable (`:1450-1468`).

## What is broken or missing for an agent

1. **No linkage to the registry.** The two paths never exchange band ids, source ids or verdicts; the same constant can be green in one and red in the other with no reconciliation row.
2. **Observations are not run-derived** (see the calibration-waiver-scope audit, stage 2).
3. **The V8 publication gate consumes this path only** (`src/farmbench/validity/gates.ts:906-927`), which is the asymmetry at the heart of this audit (stage 5).

## How to fix

- Join band results to claims by `sourceId` and emit a reconciliation (registry-green/band-red and the reverse).
- Feed run-derived observations.

## Evidence class

Source-verified. Runtime not re-probed.
