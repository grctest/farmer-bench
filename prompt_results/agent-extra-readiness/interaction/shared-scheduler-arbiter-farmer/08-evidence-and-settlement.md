# Stage 8 — Evidence and settlement

Final verdict on multi-enterprise arbitration.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop`, `lat.md/state-model.md#Active domains`.

## Evidence assembled

- **[source-verified]** complete live chains: `sortWorkOrders` → `scheduler/index.ts:666,1064,1363,1398,1472`; `preemptForHigherPriority` → `preemptQueuedOrder:1289-1325` → `:1132`; `selectNextQueuedOrder` → `:1064` → work-order completion/invariants at `:1268`.
- **[source-verified]** fairness boundary at `work-orders.ts:1409-1414`; Night bump cap at `index.ts:1973,1987`.
- **[committed-artifact]** `b22a8a34` added a `farmPlan` observation slice, improving plan visibility but not arbitration.
- No runtime probe or full dispatcher transcript (`bun` unavailable).

## Verdict

**Arbitration is live, observable and deterministic, but not starvation-free.** Three residual findings: cross-priority starvation (F1), machine-bound preemption (F2), and `fieldId` as the silent fairness unit (F3). No helper named by the prompt is dead code.
