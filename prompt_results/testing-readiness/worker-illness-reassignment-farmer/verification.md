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

## Enhancement pass

Re-verified every material claim against current source (no runtime re-probe; fixed setup unchanged: seed 42, `realism_v1`, "standard diversified farm", 365 days).

- WI-1 was invalidated: the same-Night re-onset is suppressed by the guard in `rollWorkerIllness` (`labor-system.ts:289`) reading the pre-decrement illness on `updated` (`:838`, built from `updateWorkerDay` which spreads the worker, `labor.ts:186-190`).
- Re-confirmed with current line numbers: onset/duration `labor-system.ts:278-310`; decrement `:691-698`; onset roll `:835-845`; work hours zeroed `:732-733`; availability `labor.ts:452-463`; pause `scheduler/index.ts:800-817`; `WORK_ORDER_REASSIGNED` `scheduler/index.ts:1290-1301`; delegation refusal `delegation.ts:668-716`, `:697-703`; observation `observe-views.ts:3112`; invariant bounds `invariants-foundation.ts:450-453`.
- Queries used: grep for `rollWorkerIllness|WORKER_ILLNESS`, `updateWorkerDay`, `dailyLaborCycle`; reads of `labor-system.ts`, `labor.ts`, `delegation.ts`, `scheduler/index.ts`, `observe-views.ts`, `invariants-foundation.ts`.
- Not re-verified (needs runtime): actual seeded onset for seed 42; wage/ledger consequences beyond the zeroed work-hours path.
- Evidence-class summary: source-verified 1 invalidation; runtime-probed 0; committed-artifact 0; historical 0.
