# Verification

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days, standard opening scenario. No model provider or long season was run; runtime **not re-probed**.

## What was verified

- Seeded onset, duration bounds and no re-roll while ill: `labor-system.ts:278-310`.
- Availability predicate: `labor.ts:452-463`.
- Scheduler pause for an ill bound hand: `scheduler/index.ts:800-817`.
- Reassignment refusal and auto-reassign notice: `delegation.ts:668-716`; `scheduler/index.ts:1290-1301`.
- Recovery decrement and same-Night roll ordering: `labor-system.ts:691-698,836-845`.
- Observation and invariant bounds: `observe-views.ts:3112`; `invariants-foundation.ts:450-453`.

## What was not verified

- Actual seeded onset for seed 42 (requires executing the engine; not authorized).
- Wage/ledger consequences beyond the zeroed work-hours path.
- Whether the same-Night re-onset is considered acceptable stochastic behaviour (WI-1 needs an owner decision).

Note: `rollWorkerIllness` is a module-private function in `labor-system.ts` (no `export`); it is reachable only through `createLaborSystem`. The documentation link resolves to the symbol, but tests must exercise it through the labour system rather than importing it directly.

## rg / grep queries used

- `illness|sick|absent|absence` across `src/farmbench/**/*.ts`.
- `rollWorkerIllness|illness` in `labor-system.ts`.
- `workerAvailable|illness` in `labor.ts`.
- `delegateWorkOrder|illness|WORK_ORDER_REASSIGNED` in `delegation.ts`.
- `OPERATOR_EXHAUSTED|illness|injury` under `src/farmbench/engine/scheduler`.
- `illness` in `invariants-foundation.ts`.

## Evidence summary

- Source-verified: all matrices.
- Committed-artifact: none.
- Runtime-probed: none.
- Historical: none.
