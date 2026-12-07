# Stage 3 — Budget coverage

Do the performance budgets and p95 baselines cover the realism-heavy labelled
cases, with unlabelled cases skipped rather than invented?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Budget labels | tick, observation, dispatch_round, provider_day, catalog_load, scoring | `src/farmbench/validity/performance.ts:34-49` |
| Baseline labels | scoring_full, phase_commit, archive_write, archive_verify, manifest_write, grid_night_close, provider_day | `src/farmbench/validity/performance.ts:592-605` |
| Any `realism_v1` vs `standard` label? | **No** | `src/farmbench/validity/performance.ts:592-615` |
| Unlabelled samples | Skipped (`continue`) in default compare | `src/farmbench/validity/performance.ts:641-642` |
| Required labels enforced? | Only by `--profile`'s `labelCoverage` | `scripts/validity-gates.ts:280-311` |

## Trace

- Tool/schema: `PERFORMANCE_BUDGETS`, `PERFORMANCE_BASELINE`, `REQUIRED_PROFILE_LABELS`.
- Registration/availability: exported constants.
- Handler: `comparePerformanceProfile` (`performance.ts:623`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: baseline map keyed by label.
- Observation/alert: unlabelled samples produce no failure.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#PERFORMANCE_BASELINE`.
- Evidence class: source-verified.

Verdict: **Partially functional**: no label distinguishes realism-heavy runs, so a
realism regression is only caught if it happens to inflate a generic label. See
F17-2.
