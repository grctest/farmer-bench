# Prompt: The performance-budget-gate farmer

Audit of `prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`
against the current tree on 2026-12-30. This pass re-derives the report from
current source and adds direct runtime probes of the performance suite,
profile comparison, breach injection, calibration report, release command, and
a fixed-seed (`seed: "1"`) dispatcher call.

## Verdict

**Conditional pass — the gates are real in `validity:gates --collect`, but they
are not publication gates, and the release path is currently red before it
reaches them.**

- The suspected "advisory-only" seam is only half true. `runPerformanceSuite`
  (budgets) and `runPerformanceProfile` / `performanceProfileGate` (committed
  p95 baseline) are *not* confined to `--self-check`: `scripts/validity-gates.ts#runCollection`
  runs both and folds `performance.pass` plus `performanceParity.pass` into
  its `publishable` field (`scripts/validity-gates.ts:691–712`).
- However, neither check is a named V1–V13 gate. `validityReleaseReport` and
  `evaluatePublicationGate` (`farmbench publish`) never consume performance, so
  a standalone publish can still approve a run that the collection step would
  reject. A budget breach blocks the release workflow only because the
  `validity-gates` step exits 1 (generic `blockedBy: "validity-gates"`).
- The shipped `tick` budget is 50 ms while the live 1 m-grid tick measured
  **3,505 ms** in this environment. `checkBudget` marks it `provisional: true`
  but still sets `pass: false`, `runPerformanceSuite()` returns `pass: false`,
  and `runCollection` therefore always reports `publishable: false`. The
  collection/release path is permanently red on this hardware.
- The release workflow is also blocked earlier, at its `calibration-report`
  step: `scripts/release.ts:128–142` passes `--report-only` together with
  `--evidence-out`, and `runCalibrationReport` throws for that combination
  (`scripts/calibration-report.ts:1497–1505`). Runtime probe: exit 1, no
  `dist/calibration-evidence.json`.
- The committed p95 baseline comparison itself is correct and fail-closed. An
  injected `scoring_full` p95 of 751 ms produces
  `scoring_full: p95 751ms > 750ms` and `performanceProfileGate(..., {strict:true})`
  returns `pass: false`.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Budget labels exercised | 6/6 labels measured; `tick` 3505 ms > 50 ms failed; suite `pass:false` | `runtime-probed` |
| `checkBudget` per-sample logic | warmup + median-of-4; `pass = elapsedMs <= maxMs`; 51 ms fails, 10 ms passes | `runtime-probed` + `source-verified` |
| Committed p95 baseline compare | all 7 labels within `expected × 3`; no failures | `runtime-probed` |
| Inflated p95 breach | 751 ms > 750 ms fails in both default and strict comparison | `runtime-probed` |
| `--profile` CLI exit path | payload `pass` includes `comparison.pass`; returns exit 1 on failure | `source-verified` |
| Calibration acceptance gate | live caller `calibration-report`; report is `blocked` with 2 missing observations | `runtime-probed` |
| Calibration release step | `--report-only --evidence-out` throws; exit 1; V8 artifact never written | `runtime-probed` |
| Release wiring of performance | live via `validity-gates --collect`; absent from `validityReleaseReport` / `evaluatePublicationGate` | `source-verified` |
| Agent-facing surface | seed-1 `get_validity_status` exposes V1–V13 but no performance/budget fields | `runtime-probed` |
| `--self-check` end-to-end | completed (19m27s): exit 1, `pass:false`, `harnessPass:false`, `releasePublishable:false`; budget `tick: 3360ms > 50ms`, profile parity `pass:true` | `runtime-probed` |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-measure.md](02-measure.md)
- [03-per-sample-check.md](03-per-sample-check.md)
- [04-baseline-compare.md](04-baseline-compare.md)
- [05-breach-probe.md](05-breach-probe.md)
- [06-calibration-gate.md](06-calibration-gate.md)
- [07-release-wiring.md](07-release-wiring.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method

- Evidence classes: `source-verified` (symbol/file/caller trace) and
  `runtime-probed` (direct module probe, seam-1 dispatcher probe, or script
  run). No live model provider was invoked.
- Source anchor: every `src/...ts#symbol`, `scripts/...ts#symbol` and
  `lat.md/...#Heading` cited below was resolved against the current tree.
- Probes were run with Bun 1.5.0 from the repo root. The seeded dispatcher probe
  used `createRun({seed: "1"})`.

