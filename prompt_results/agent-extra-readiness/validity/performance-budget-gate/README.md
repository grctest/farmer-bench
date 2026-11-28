# Performance-budget-gate farmer — audit index

**Verdict: Partially functional.** The budget suite and the committed p95 comparator are live and now gate `--self-check` and `--collect`; they are still absent from `validityReleaseReport`/V1–V10 and from the publication CLI, and the release validity step is red for an unrelated baseline-beatability failure. Technical support: partial. Economic/profitability outcome: not the lens, not re-probed.

Evidence labels used below: **source-verified** (direct reads of current `src/`, `scripts/`, `lat.md/`) and **runtime-probed** (read-only `bun run scripts/validity-gates.ts -- --self-check [--baseline committed] [--pretty]` and inline `bun -e` module probes, 2026-11-28). No live model provider was invoked.

## Stage map

| Stage | Document | State |
|---|---|---|
| 1 Orientation | `01-orientation.md` | works |
| 2 Measure | `02-measure.md` | works |
| 3 Per-sample check | `03-per-sample-check.md` | works |
| 4 Baseline compare | `04-baseline-compare.md` | works in scripts, advisory to gates |
| 5 Breach probe | `05-breach-probe.md` | works in scripts, not in release report |
| 6 Calibration gate | `06-calibration-gate.md` | report-only |
| 7 Release wiring | `07-release-wiring.md` | partial / blocked by baseline |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | partial |

## Top findings

See `findings-and-fixes.md`. Severity order: P14-F1 (High), P14-F2 (High), P14-F3/P14-F4/P14-F5 (Medium), P14-F6 (Low).

## Resolved since the stale deliverable

- `runPerformanceProfile` and `comparePerformanceProfile` now have production callers in `scripts/validity-gates.ts` — the stale "no caller" finding is **fixed**.
- `COMMITTED_BASELINE_GATE_INPUT` NAV/hash values now match recomputation — the stale "NAV drift" cause is **fixed**; the gate still fails for a different reason (P14-F2).
- A profile with min/stdev/CPU/heap and 7 labels is now emitted in self-check and collection output — the stale "never produces the documented profile" finding is **fixed** at the CLI level (still no file artifact flag, P14-F5).
