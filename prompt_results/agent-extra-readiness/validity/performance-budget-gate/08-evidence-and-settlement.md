# Stage 8 — Evidence and settlement

Verdict: partial. Evidence: source-verified + runtime-probed.

Observable evidence: `--self-check` emits `performance`, `performanceProfile`, `performanceParity`, `release`, `harnessPass`, `pass` and optional `baselineGate`; `--collect` emits `performanceProfile`, `performanceParity`, `report`, `publishable` and `missing`. The profile carries `platform`, `nodeVersion`, `cpuModel`, `loadAvg1`, warmup/timed counts and per-label p50/p95/max/min/stdev/CPU/heap (`performance.ts:208-236,511-521`). No file artifact flag exists (P14-F5) and no public facet exports these helpers.

Settlement: none by design — the profiler uses a temp SQLite store and `mkdtemp`/`rm` in `finally` (`performance.ts:358-370,507-510`), so samples never mutate farm state, ledger or NAV. A breach changes a CLI exit/blocked step, not cash or inventory.

For the agent, the only way to see a specific breach is the JSON failure string (`label: p95 X > limit` or `parity mismatch`); it is not surfaced as a tool observation or a `ValidityGateResult` (P14-F1).
