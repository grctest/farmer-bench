# 07 — Three-strike lockout

Stage: check whether repeated capped calls wrongly accumulate strikes and lock the agent out of ancillary tools.

## Contract

`lat.md/tools.md` documents a three-strike lock on identical failing calls (`LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`), keyed on a canonical hash of the call arguments so reordering keys cannot evade it. `lat.md/enterprise-economics.md#Ancillary income` says a capped call returns `OK`.

## What works

- `src/farmbench/runner/dispatcher.ts#invokeToolCore` computes `failureKey = name + canonicalHash(args)`, checks `currentFailureCount >= 2` and returns `LIMIT_REACHED` on the third identical failing call.
- The counter increments only when the result status is not `ok`/`queued`/`partial`, and is deleted on success (`dispatcher.ts:1740-1746`). Phase advancement clears `failureCounts` and `lockedCalls` (`dispatcher.ts:1544`, `1700`, `1727`).
- Seed-1 probe: the same `record_ancillary_income {offFarmHours: 8, wageCentsPerHour: 2000}` called four times in the morning returned `OK` every time; `session.failureCounts.size === 0` and `session.lockedCalls.size === 0` throughout; cash stopped at +6000 after the first call (`runtime-probed`).
- Genuine rejections do lock as designed: three identical `NO_OFFER` calls returned `LIMIT_REACHED` on the third with `lockedUntilPhase: 'next phase'` (`runtime-probed`).
- Strike state is visible via `get_observation.phaseLocks` after a rejection (`runtime-probed`; `src/farmbench/tools/tool-codes.ts#withObservationRounds`, attached at `dispatcher.ts:1685`).

## What is broken or missing

1. **Not surfaced before the first failure.** `buildObservation` carries no failure-count field; only `get_observation` (tool) attaches `phaseLocks` once failures exist. An agent that never calls `get_observation` cannot see an approaching lock (`runtime-probed`: fresh `get_observation` had `phaseLocks: []`; after one rejection it showed `failureCount: 1`).
2. **Locks are keyed to exact arguments, not the tool.** An agent can evade a lock by varying an irrelevant argument; that is the documented design, but it means an agent that repeats a *capped* call with slightly different hours will never accumulate a lock even if the call were rejected. For the cap path this is irrelevant because the cap returns `OK`.

## Fix

- Include `phaseLocks` in `buildObservation` (or a small `strike` summary) so the agent can see strike status before acting; the data is already computed by `sessionOperatorTelemetry`.
- No change is needed for the cap path; caps never increment the strike counter.

## Evidence

- `runtime-probed`: 4 identical capped calls → all `OK`, failures 0, locks 0.
- `runtime-probed`: 3 identical `NO_OFFER` calls → third `LIMIT_REACHED`, `lockedCalls` size 1.
- `runtime-probed`: `get_observation` after one rejection → `phaseLocks: [{tool: 'record_ancillary_income', failureCount: 1, clearingPhase: 'afternoon', expectedRecoveryTick: 1}]`.
- `source-verified`: `dispatcher.ts` lines 1368-1380, 1740-1746; `tool-codes.ts#withObservationRounds`.
