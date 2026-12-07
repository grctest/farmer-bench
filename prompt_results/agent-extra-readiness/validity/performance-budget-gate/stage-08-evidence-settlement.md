# Stage 8 — Evidence and settlement

Does a budget breach block publication, or only produce an advisory profile?

## Evidence matrix

| Scenario | Outcome | Source |
| --- | --- | --- |
| Inflated p95 past tolerance | `performanceParity.pass=false` → `publishable=false` → `--collect` exits 1 → release `blockedBy` | `scripts/validity-gates.ts:661,667-668,688`, `scripts/release.ts:294-297` |
| Dropped/missing label | Silently skipped by `comparePerformanceProfile` → no block | `src/farmbench/validity/performance.ts:641-642` |
| Per-budget failure only | Self-check exit 1; no release effect | `scripts/validity-gates.ts:110,381-388` |
| Calibration band failure | `calibration:report` exits 1 | `scripts/calibration-report.ts:1443-1446` |

## Trace

- Tool/schema: collection artifact + release artifact.
- Registration/availability: release `validity-gates --collect`, `publish`,
  `calibration-report`.
- Handler: `runCollection`, `runCalibrationReport`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `dist/release.json` only written when publishable
  (`scripts/release.ts:460-467`).
- Observation/alert: `blockedBy` and `release.json.validity`.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/validity-gates.ts#runCollection`.
- Evidence class: source-verified.

Verdict: **Partially functional**: a real p95 breach blocks; a missing case or
a per-budget regression does not.
