# Stage 6 — Calibration gate

Does `calibrationAcceptanceGate` turn band dispositions into a publish
decision?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Missing observation blocks? | Yes → `ok:false` | `src/farmbench/validity/calibration.ts:1415-1431` |
| Unit mismatch blocks? | Yes | `src/farmbench/validity/calibration.ts:1418-1421` |
| Out-of-band needs scoped review? | Yes; no auto-pass | `src/farmbench/validity/calibration.ts:1432-1450` |
| Live caller | `scripts/calibration-report.ts:1310` | `scripts/calibration-report.ts:1253,1374` |
| Decision gates release? | Yes: `acceptanceGate.ok` is part of `ok` (`:1358`) which returns exit 1 (`:1443-1446`) | `scripts/calibration-report.ts:1351-1359` |
| Release command includes it? | Yes: `calibration-report` runs `calibration:report --evidence-out` | `scripts/release.ts:129-139` |
| Current state | `market-analyst-accuracy`/`market-analyst-bias` are unobserved → gate blocked | `lat.md/validity.md#Calibration and performance` |

## Trace

- Tool/schema: `CalibrationBandResult[]` → `CalibrationAcceptanceGate`.
- Registration/availability: release command `calibration-report`.
- Handler: `calibrationAcceptanceGate` (`calibration.ts:1409`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: blockers registry + reconciliation.
- Observation/alert: JSON `acceptanceGate` plus exit code.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate`.
- Evidence class: source-verified.

Verdict: **Partially functional**. It is genuinely wired to a release decision,
but because two analyst bands are unobserved the release chain is permanently
blocked at this step, so no downstream gate can ever be the deciding one.
See F14-3.
