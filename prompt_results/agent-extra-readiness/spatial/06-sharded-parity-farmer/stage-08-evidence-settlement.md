# Stage 8: Evidence and settlement

Does the harness publish a comparison of two real implementations with a trustworthy
verdict?

| Gate | Status |
| --- | --- |
| Exposed | Yes |
| Reachable | Yes |
| Executed | Not re-probed |
| Effective | Yes for layers=1 |
| Observable | Yes (`grid_night_close` parity) |
| Settled | Yes (release gate) |
| Repeatable | Yes |

## Trace

- Tool/schema: `PerformanceSample.parity` / `parities`
  (`validity/performance.ts:197-204`).
- Registration/availability: `runPerformanceProfile` (`:400`).
- Handler: builds one parity entry per shard count and a combined `parity`
  (`:435-465`), attaches them to the `grid_night_close` sample (`:474`).
- Engine mutation: none.
- Scheduler/Night caller: `comparePerformanceProfile` / `performanceProfileGate`
  (`:623`, `:689`) consume `parity.pass`; `lat.md/validity.md:59` states it is a release-gate
  input.
- Persisted state/invariants: profile result is serializable evidence.
- Observation/alert: failures name the shard count and both digests.
- Ledger/NAV: none.
- Source symbol: `performance.ts:435`, `:474`, `:632`.
- Evidence class: source-verified; runtime **not re-probed**.

Verdict is trustworthy for the tested shape but not for the production shape (18 layers), and
the live notice misuses the kernel input (SP-01).
