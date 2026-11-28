# Realism-performance-parity-gate farmer — audit index

**Verdict: Partially functional.** The profiler and committed-p95 comparator are now live and gate `--self-check`/`--collect`, and the night-close parity assertion executes inside the profiler. The hot-path budget table still omits grid and persistence labels, there is no fixed-seed `standard` ruleset hash/NAV parity command, and the profile is not written as a hashed artifact. Technical support: partial. Economic outcome: not this lens, not re-probed.

Evidence: **source-verified** (direct reads) and **runtime-probed** (read-only `--self-check --pretty` and inline `bun -e` probes, 2026-11-28). No live model provider.

## Stage map

| Stage | Document | State |
|---|---|---|
| 1 Ruleset parity | `01-ruleset-parity.md` | structural, no gate |
| 2 Sharded vs inline | `02-sharded-vs-inline.md` | math holds, live in profiler |
| 3 Budget coverage | `03-budget-coverage.md` | partial |
| 4 Regression detection | `04-regression-detection.md` | works in scripts |
| 5 Evidence | `05-evidence.md` | partial |

## Resolved since the stale deliverable

- `runPerformanceProfile`/`comparePerformanceProfile` now have live callers (`scripts/validity-gates.ts:278-279,576-577`) and affect `harnessPass`/`publishable`.
- The `nightCloseSync` vs `nightCloseShardedInline` parity proof is computed on every profiler run (`performance.ts:383-407`) rather than being an uncalled helper.
