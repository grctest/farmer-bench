# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show the cap-driven fallback and held invariants in sealed coverage state, or is it cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Coverage view, effects. |
| Reachable | Yes | Large zoned orders. |
| Executed | Not re-probed | No runtime probe authorized. |
| Effective | Source-verified | Stages 3-7. |
| Observable | Partial | Note transient; doneRuns persisted. |
| Settled/durable | Partial | Coverage on the order; note not. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Tool/schema:** scheduler advance.
- **Handler:** `advanceWorkOrder`.
- **Engine mutation:** coverage fields.
- **Scheduler/Night caller:** `runScheduler`.
- **Persisted state/invariants:** invariants on every tool result.
- **Observation/alert:** `WORK_ORDER_MASK_FALLBACK` effect.
- **Ledger/NAV:** progress stays acres-exact, so completion-driven effects are unaffected.
- **Source symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Evidence class:** source-verified; runtime not collected.

## Result

Not verifiable at runtime in this audit. Source evidence shows the fallback is cap-driven and progress is acres-exact on both paths, so it is not cosmetic; what is missing is a persisted, agent-readable record of which cap fired and the committed permille. A `--seed 1` probe that creates an order large enough to cross each cap and reads `doneRuns` plus the effect stream is the needed runtime evidence.
