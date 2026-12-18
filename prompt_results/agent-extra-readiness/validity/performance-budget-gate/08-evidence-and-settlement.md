# Stage 8 - Evidence and settlement

**Question:** does a budget breach block publication, or only produce an advisory profile?

## What evidence exists

| Evidence | Producer | Consumed by |
| --- | --- | --- |
| `PerformanceProfile` (7 samples, p50/p95/min/max/stdev, CPU, heap, machine metadata, parity digests) | `src/farmbench/validity/performance.ts#runPerformanceProfile` | `scripts/validity-gates.ts#runProfile`, `#runSelfCheck`, `#runCollection` |
| Comparison `{ pass, failures }` | `#comparePerformanceProfile` / `#comparePerformanceProfileStrict` | same three |
| Budget checks `{ label, elapsedMs, maxMs, pass }` | `#runPerformanceSuite` | `#runSelfCheck` only |
| Full-year bench (`tick` p95 6265.164 ms, `gridNightClose` p95 53.639 ms, total 2,407,857.72 ms) | `scripts/bench/tick-bench.ts --year` -> `realism/bench/bench.json` | `scripts/bench/check-budgets.ts` |
| Committed bench baseline (`tickP95Ms` 6265.164, `gridNightCloseP95Ms` 53.639, multiplier 1.25) | `realism/baseline/2026-12-01/baseline.perf.json` | `check-budgets.ts` |

The full-year bench total (~40 minutes for 1,460 ticks) is the engine wall time of one 365-day realism season before any provider latency - meaningful context for an agent that plays the same season through tool calls.

## What works

- The baseline comparison is a real, pure decision function, and in the release wrapper its verdict is ANDed into the `--collect` exit code (`scripts/validity-gates.ts#runCollection`, lines 686-687, 708).
- The profile carries the machine metadata and per-sample distribution an operator needs to judge a regression, plus sync/sharded parity digests at 1/2/4/8 shards.
- No performance verdict mutates farm state or posts cash: `comparePerformanceProfile` and `runPerformanceSuite` are read-only. That also means nothing settles on their result unless a gate consumes it.

## What is broken/missing

**H-2 (High): the only automated perf gate validates a stale artifact against itself.** `bun run check` runs `check-budgets` (`package.json`, line 15), which only reads the committed `realism/bench/bench.json` and `realism/baseline/2026-12-01/baseline.perf.json`. Nothing in `check` regenerates the bench (`bench:year` is a manual script), so a code change that makes ticks slower leaves `bench.json` unchanged and the gate still passes. The gate catches baseline/artifact drift, not code performance.

**H-3 (High): the committed baseline ratifies a 125x budget breach.** `PERFORMANCE_BUDGETS` sets the tick budget at 50 ms (`performance.ts`, line 41) and `lat.md/validity.md` § *Calibration and performance* acknowledges the live Night tick was ~2 s. The bench baseline records `tickP95Ms: 6265.164` and `check-budgets` passes it because the limit is `6265.164 x 1.25 = 7831.455` (`check-budgets.ts`, `P95_REGRESSION_MULTIPLIER` = 1.25). The synthetic 500 ms budget is skipped for this artifact: `realismP95` is undefined in `bench.json` and the `fullYear` branch only compares against the baseline (lines 96-107). So the gate can only catch a 25% regression from an already-unacceptable number.

**M-7 (Medium): the verdict is not in the published release evidence.** `scripts/release.ts#writeReleaseJson` omits it, and `flattenValidityEvidence` writes only `evidence` to `dist/validity-evidence.json`; an auditor of `dist/release.json` cannot tell whether the profile passed. (See stage 7.)

**M-8 (Medium) / M-10 (Medium): the playing agent never sees it, and `publish` itself doesn't consume it.** No tool or dashboard route exposes the budget/baseline (stage 1), and `evaluatePublicationGate`'s `allowed` does not include any performance check (stage 7).

## Answer to the stage question

- A **p95 baseline breach** blocks the release *wrapper* (`--collect` exit code), but not `farmbench publish`, and on a clean checkout the wrapper stops earlier.
- A **`PERFORMANCE_BUDGETS` breach** blocks nothing except a manual `--self-check`; it is purely advisory.
- The **calibration acceptance gate** blocks the release through `calibration-report`'s exit code and is re-derived by V8.

## Fix

- H-2: regenerate the bench inside the gate (or fail when `bench.json` is older than a fixed threshold), and compare a fresh run rather than only the committed file.
- H-3: reconcile the two baseline languages - ratchet `tickP95Ms` down toward the 50 ms budget (or publish an explicit interim multiple with an owner and expiry), and apply one multiplier consistently instead of 1.25 here and 3 in `PERFORMANCE_BASELINE`.
- M-7/M-8/M-10: see stages 7 and 1.
