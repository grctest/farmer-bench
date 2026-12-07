# Stage 3: Condition check

Does `resumeConditionsMet` gate auto-resume on real state?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `resumeConditionsMet(order, observed)` (`carry-over.ts:228-272`) |
| Registration/availability | exported; callers `autoResumeDecision` (`:733`), `predictedClearTick` (`:507`), `commercial-helpers.ts:114` |
| Handler | compares observed soil temp/moisture, wind, rain, smoke and lightning against the order's gates |
| Engine mutation | none (pure predicate) |
| Scheduler/Night caller | through `autoResumeDecision` in the Night plan (`scheduler/index.ts:2272-2289`) |
| Persisted state/invariants | observed conditions come from `observedConditionsForOrder(state, order, clock, seed)` |
| Observation/alert | hold reason `resume conditions are not met` (`carry-over.ts:731-740`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` |
| Evidence class | source-verified |

An order with no gates returns `true` (only window/bindings constrain it). If gates exist but `observed` is undefined, `autoResumeDecision` holds rather than resuming (`:724-730`), so a missing observation cannot silently pass a gate. Observed inputs are required finite (`requireObserved`, `:875-891`).
