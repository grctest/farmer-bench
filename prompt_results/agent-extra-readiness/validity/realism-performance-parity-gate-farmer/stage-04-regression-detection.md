# Stage 4 — Regression detection

Does a budget or profile comparison actually flag a regression when realism
domains activate?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| p95 over tolerance flagged? | Yes | `src/farmbench/validity/performance.ts:643-646` |
| Parity mismatch flagged? | Yes | `src/farmbench/validity/performance.ts:629-637` |
| Missing label flagged by default? | No | `src/farmbench/validity/performance.ts:641-642` |
| Missing label flagged strictly? | Yes | `src/farmbench/validity/performance.ts:666-670` |
| Release uses which? | Default (`comparePerformanceProfile`) | `scripts/validity-gates.ts:661` |
| Does a regression block release? | Yes, via `publishable` | `scripts/validity-gates.ts:667-668` |

## Trace

- Tool/schema: `PerformanceProfile`.
- Registration/availability: `--collect` (release), `--profile`, `--self-check`.
- Handler: `comparePerformanceProfile` (`performance.ts:623`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `{ pass, failures }`.
- Observation/alert: `failures[]`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#comparePerformanceProfile`.
- Evidence class: source-verified.

Verdict: **Partially functional**: a genuine p95 blow-up or parity break is
flagged and blocks; a *dropped* realism case is silently skipped on the release
path.
