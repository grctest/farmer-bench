# Performance-budget gate audit

Audit of FarmBench under one narrow lens: **do performance budgets compare against a committed baseline and gate, or do they only emit advisory profiles?**

- Repo root: `/workspace/farmer-bench`
- Prompt executed: `prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`
- Method: static trace of every named helper to its live callers plus one cheap in-process probe of the pure comparison functions (no tests, benches, or season simulations were run; compute was limited).
- Reading scope honoured: every non-test `lat.md/*.md` doc and the root `README.md`.

## Deliverables

| File | Stage (prompt §3) | Contents |
| --- | --- | --- |
| [01-orientation.md](01-orientation.md) | 1 Orientation | What budgets/baseline the agent and operator can actually see |
| [02-measure.md](02-measure.md) | 2 Measure | `runPerformanceSuite`, the six `PERFORMANCE_BUDGETS` labels, fixed seeds |
| [03-per-sample-check.md](03-per-sample-check.md) | 3 Per-sample check | `measureBudget` warmup/median, `checkBudget` pass logic |
| [04-baseline-compare.md](04-baseline-compare.md) | 4 Baseline compare | `PERFORMANCE_BASELINE`, `comparePerformanceProfile`, required labels |
| [05-breach-probe.md](05-breach-probe.md) | 5 Breach probe | Inflated p95 and empty-profile probe results |
| [06-calibration-gate.md](06-calibration-gate.md) | 6 Calibration gate | `calibrationAcceptanceGate` and V8 wiring |
| [07-release-wiring.md](07-release-wiring.md) | 7 Release wiring | `RELEASE_COMMANDS`, `--collect`, `--self-check`, `--profile`, `check` |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 Evidence and settlement | What reaches `publish`, `dist/release.json`, and the agent |
| [findings-and-fixes.md](findings-and-fixes.md) | all | Severity-ranked findings with file/symbol fixes |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 3 |
| Medium | 10 |
| Low | 9 |

The three High findings are: the `PERFORMANCE_BUDGETS` suite has no release, `check` or CI caller (H-1); the only automated perf gate validates a stale committed bench artifact against a self-recorded baseline (H-2); and that baseline ratifies a 6,265 ms tick p95 against a published 50 ms budget (H-3).

## One-paragraph verdict

`comparePerformanceProfile` is **not** a dead seam: `scripts/validity-gates.ts#runCollection` runs it and folds its verdict into `publishable`, and `runCollection` is a `RELEASE_COMMANDS` step. But `PERFORMANCE_BUDGETS`/`checkBudget` run only under `--self-check`, which no release path, `bun run check`, or in-repo CI invokes; performance is still not a V-gate in `validityReleaseReport`, so `farmbench publish` itself is performance-blind; and the release chain on a clean checkout cannot reach the performance step (calibration exits 1 on three open blockers, and `dist/validity-evidence-input.json` is required but absent). The only perf gate inside `bun run check` (`scripts/bench/check-budgets.ts`) passes a 6,265 ms tick against a 6,265 ms baseline while the published budget is 50 ms.
