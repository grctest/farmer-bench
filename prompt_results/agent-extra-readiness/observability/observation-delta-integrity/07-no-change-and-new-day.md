# Stage 7 — No-change and new day

## Question

Does an unchanged observation yield no deltas, and does a new day yield the full view?

## Intended contract (docs)

`lat.md/runner-internals.md#Observation and result caching` describes identity-keyed view reuse; `lat.md/simulation.md#Phase clock` fixes the day boundary. The audit lens requires that a no-op pair emits no spurious deltas and that crossing a day resets to a full, reconcilable view.

## What works

`delta-reconcile.ts` (seed 1):

| Case | Observed |
|---|---|
| `observationDelta(after, after)` | Keys are only `yearIndex, day, phase, date, fromTick, toTick`; `hasChanges:false`, `hasFinanceDelta:false`, `hasNoticeDelta:false`, `hasWorkOrderDelta:false` |
| `observationDelta(after, nextDay)` where next day = 2 | `returnedFullView:true` (keys `yearIndex, day, phase, tick, date, cashCents, opportunities, domains, …`), `returnedDelta:false` |

`src/farmbench/engine/observe.ts#observationDelta:1387-1393` correctly returns `current` on a null previous or a changed day, and the empty-delta path at lines 1455-1456 omits both `financeDelta` and `changes`.

## What is broken or missing for an AI agent

- **No kind discriminator.** A consumer must check for `changes`/`financeDelta` to tell a delta from a full view; neither shape carries a `kind` tag. A malformed or hand-built observation could be misclassified.
- **Full view is only returned on a day change, not on a phase change.** As noted in stage 4, the guard ignores `phase`, so an evening→night pair on the same day returns a delta that omits phase-varying fields.
- **Reflection blocks the after sample.** The season probe's `get_observation` at ticks 1095/1459 returned `PHASE_NOT_ALLOWED` because `dispatcher.ts#availableToolsForSession:494` removes it in reflection. An agent that samples right after `end_phase` into reflection cannot capture the day-boundary view it needs.
- The no-change result still carries `fromTick`/`toTick` metadata, which is harmless but has no documented meaning for an unchanged pair.

## Fix

1. Add `kind:'observation' | 'delta'` to both return shapes and switch consumers on it.
2. Include `phase` in the full-view guard, or carry `beforePhase`/`afterPhase` in the delta.
3. Allow `get_observation` in reflection so the day-boundary view is always capturable.
4. Document `fromTick`/`toTick` semantics in the delta contract.

## Evidence citations

`src/farmbench/engine/observe.ts#observationDelta:1383-1458`, `#ObservationDelta:638-663`; `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497`; `lat.md/runner-internals.md#Observation and result caching`, `lat.md/simulation.md#Phase clock`; seed-1 probes `delta-reconcile.ts` (`noChange`, `newDay`), `season-attempts.ts`.
