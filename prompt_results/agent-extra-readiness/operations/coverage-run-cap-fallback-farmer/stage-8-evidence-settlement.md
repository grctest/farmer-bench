# Stage 8 - Evidence and settlement

## Is the fallback observable in settled state?

- The note becomes a notice: scheduler `emit` effect (`src/farmbench/engine/scheduler/index.ts:1108-1122`) -> `applyEffect` `case 'emit'` appends to `state.notices` (`src/farmbench/engine/effects.ts:165-184`) -> `Observation.notices` (`src/farmbench/engine/observe.ts`, notice list). The agent can see `WORK_ORDER_MASK_FALLBACK` with the order id and reason, subject to the documented notice cap.
- Settlement is unaffected by the fallback: `doneAcres`/`zoneProgress`/`progressPct` are computed before encoding and do not depend on `doneRuns` (`work-orders.ts:1300-1318`); `zoneFactor`/`applyZoneCompletion` use zone acres, not the mask (`engine/scheduler/zone-commit.ts`).
- Persisted state: `doneRuns` and optional `dirtyChunks` are part of `WorkOrderCoverage` (`work-orders.ts:402-408`) and pass `assertStateInvariants` on every commit.

## What is not proven here

- No `--seed 1` 365-day run was executed in this batch. Persistence of the notice across a season and the exact notice-cap interaction are **not re-probed**.
- The permille value is not in the notice (F3) and the encoded run kind is not on the order view, so an agent that missed the transient notice cannot reconstruct which path an order took.

## Verdict

The cap-driven fallback is live, logged and invariant-checked; its observability is transient and its text under-specified, but it is not cosmetic.
