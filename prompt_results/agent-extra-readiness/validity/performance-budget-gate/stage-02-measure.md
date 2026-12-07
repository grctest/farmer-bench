# Stage 2 — Measure

Are the `PERFORMANCE_BUDGETS` labels exercised on a fixed-seed season?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Suite measures every budget label? | Yes: catalog_load, tick, observation, scoring, dispatch_round, provider_day | `src/farmbench/validity/performance.ts:154-191` |
| Where is the suite run? | `runSelfCheck` only (`performance` field) | `scripts/validity-gates.ts:357,387` |
| Is `--self-check` a release command? | **No** | `scripts/release.ts:118-190` |
| Profile suite (p95) measured on release? | Yes via `--collect` | `scripts/validity-gates.ts:660-661` |

## Trace

- Tool/schema: `PerformanceSuiteResult`.
- Registration/availability: reachable only from `--self-check`.
- Handler: `runPerformanceSuite` (`performance.ts:154`).
- Engine mutation: none (read-only measurements).
- Scheduler/Night caller: none.
- Persisted state/invariants: `checks[]` with `pass`.
- Observation/alert: `harnessPass` includes `performance.pass`
  (`scripts/validity-gates.ts:381-388`), but only for the self-check exit code.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#runPerformanceSuite`.
- Evidence class: source-verified.

Verdict: **Partially functional**. Measured, but not on the release path. See
F14-1.
