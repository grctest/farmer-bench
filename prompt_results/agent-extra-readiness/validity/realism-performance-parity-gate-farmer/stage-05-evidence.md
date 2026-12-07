# Stage 5 — Evidence

Does the profile artifact carry platform/CPU metadata and a before/after p95
with a hash-parity proof?

## Evidence matrix

| Field | Present? | Source |
| --- | --- | --- |
| `platform` | Yes | `src/farmbench/validity/performance.ts:581` |
| `cpuModel` | Yes (may be `unknown`) | `src/farmbench/validity/performance.ts:583` |
| `loadAvg1` | Yes | `src/farmbench/validity/performance.ts:584` |
| `nodeVersion` | Yes | `src/farmbench/validity/performance.ts:582` |
| per-sample p50/p95/max/min/stdev | Yes | `src/farmbench/validity/performance.ts:303-321` |
| hash-parity proof | Yes: `hashF32([value])` digests per shard count | `src/farmbench/validity/performance.ts:444,448` |
| before/after **p95** pair | **No** — parity records values/digests, not timings | `src/farmbench/validity/performance.ts:195-207` |

## Trace

- Tool/schema: `PerformanceProfile`, `NightCloseParity`.
- Registration/availability: `--profile` artifact with canonical hash.
- Handler: `runPerformanceProfile` (`performance.ts:400`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: temp stores closed/removed in `finally`
  (`performance.ts:574-577`).
- Observation/alert: `comparison`, `parity`, `labelCoverage`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#PerformanceProfile`.
- Evidence class: source-verified.

Verdict: **Partially functional**: metadata and hash parity are present; the
before/after p95 comparison is not recorded as a pair.
