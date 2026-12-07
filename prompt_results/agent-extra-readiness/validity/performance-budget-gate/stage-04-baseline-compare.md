# Stage 4 — Baseline compare

Does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE`
tolerances?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Uses p95 not one sample? | Yes: `sample.p95Ms > limit` | `src/farmbench/validity/performance.ts:644-646` |
| Limit derivation | `Math.ceil(expected * toleranceMultiplier)` | `src/farmbench/validity/performance.ts:643` |
| Parity failures included? | Yes, per shard count | `src/farmbench/validity/performance.ts:629-637` |
| Live callers | `scripts/validity-gates.ts:279` (`--profile`), `:359` (`--self-check`), `:661` (`--collect`), `performanceProfileGate` | `src/farmbench/validity/performance.ts:689-697` |
| Release path caller | `runCollection` folds `performanceParity.pass` into `publishable` | `scripts/validity-gates.ts:661,667-668` |

## Trace

- Tool/schema: `PerformanceProfile` → `{ pass, failures }`.
- Registration/availability: reachable from `--collect` (release) and
  `--profile`/`--self-check`.
- Handler: `comparePerformanceProfile` (`performance.ts:623`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: unknown labels are skipped (`continue`,
  `performance.ts:641-642`).
- Observation/alert: `failures[]` names the breached label and limit.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#comparePerformanceProfile`.
- Evidence class: source-verified.

Verdict: **Fully functional** for the baseline comparison itself.
