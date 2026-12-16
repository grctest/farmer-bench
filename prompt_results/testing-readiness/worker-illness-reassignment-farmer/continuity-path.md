# Continuity path: onset -> availability -> reassignment -> recovery

Docs: `lat.md/community-welfare.md#Owner wellbeing`, `#Owner work capacity`; `lat.md/machinery-labor.md#Labor`; `lat.md/invariants.md#Foundation and extra`; `lat.md/tool-plumbing.md#Livestock action tables`.
Source: `src/farmbench/engine/labor-system.ts`, `labor.ts`, `delegation.ts`, `scheduler/index.ts`, `state/invariants-foundation.ts`, `observe.ts`, `observe-views.ts`.

## 1. Illness onset - deterministic (source-verified, not-probed)

`rollWorkerIllness` (labor-system.ts:315-348) runs once per worker-night when the worker is neither injured nor already ill:

- risk draw: `uniform(seed, 'labor', day, rngPhaseCoordinate(yearIndex,'night','worker-illness',worker.id), 0)`; onsets when `draw < WORKER_ILLNESS_DAILY_RISK` (0.003).
- duration draw: a second coordinate `worker-illness-duration`; `daysRemaining = 2 + floor(draw * 3)` -> 2, 3 or 4 days (`WORKER_ILLNESS_MIN_DAYS = 2`, `WORKER_ILLNESS_DURATION_DAYS = 3`).
- a notice is pushed: id `NOTICE-ILLNESS-<worker>-<year>-<day>`, code `WORKER_ILLNESS`, message "temporarily ill; reassign scheduled work" (labor-system.ts:866-875).

The same seed/day/worker always yields the same onset, so seed 1 can be replayed exactly.

## 2. Availability - guarded

`workerAvailable` (labor.ts:491-502) returns false when not employed, injured, ill, on approved time off, at fatigue >= 90, or asked for more than 1.5x shift hours. The scheduler applies it to new bindings (scheduler/index.ts:309) and to existing bindings (index.ts:867-873 pauses an active order when its bound hand becomes injured or ill). Duration is persisted on the worker seam and bounded to 1..4 by `invariants-foundation.ts:443-446`.

## 3. Reassignment - guarded, but the code is ambiguous

`delegateWorkOrder` (delegation.ts:823+) refuses an ill/injured/exhausted hand with `OPERATOR_EXHAUSTED` (lines 852-858). The refusal returns no replacement state, so the work order is unchanged. Delegating to a healthy, qualified hand proceeds after manager authority and spend checks.

## 4. Recovery - guarded

Night decrements `daysRemaining` and clears the record at zero (labor-system.ts:719-726). Time-off recovery uses the same path. `workerAvailable` then returns true again (subject to fatigue/shift), and the scheduler can rebind the order.

## 5. Observation and invariants

- `CrewReadinessObservation` (observe.ts:1767+) publishes the crew view; the projection spreads `illness` when present (observe-views.ts:4729) and the readiness block is wired into `Observation.readiness.crew` (observe.ts:4624).
- `WORKER_ILLNESS` notice is the only dedicated illness notice; it is emitted once at onset.
- Invariant bounds: 1..4 days; a corrupt value fails the tick.

## Ledger/wage effect

An ill hand cannot be assigned or dispatched; standing-duty hours are only accrued when worked, so illness removes wage accrual for those hours rather than paying them. No illness-specific pay posting exists (source-verified by absence of an illness branch in payroll code).
