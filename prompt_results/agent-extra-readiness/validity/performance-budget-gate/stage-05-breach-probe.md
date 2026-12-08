# Stage 5 — Breach probe

If one p95 is inflated past tolerance, does the comparison report failure?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Inflated p95 above limit | `failures.push(...)`, `pass` false | `src/farmbench/validity/performance.ts:644-648` |
| Parody mismatch | Also fails | `src/farmbench/validity/performance.ts:632-637` |
| Strict profile flags profile labels missing from the baseline | Yes (`comparePerformanceProfileStrict`) | `src/farmbench/validity/performance.ts:651-677` |
| Strict profile flags a baseline label missing from the profile | **No** - it iterates `profile.samples`, so an absent sample is never visited | `src/farmbench/validity/performance.ts:656-670` |
| Default profile silently skips missing labels | Yes (`continue`) | `src/farmbench/validity/performance.ts:641-642` |

## Trace

- Tool/schema: `PerformanceProfile`.
- Registration/availability: `performanceProfileGate(profile,{strict})`.
- Handler: `comparePerformanceProfile`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `pass = failures.length === 0`.
- Observation/alert: failures array.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#comparePerformanceProfile`.
- Evidence class: source-verified (arithmetic; not run).

Verdict: **Fully functional** for a genuinely inflated p95. The residual gap
is a *missing* label, which is silently skipped in the non-strict path used by
`runCollection` (see F14-2).
