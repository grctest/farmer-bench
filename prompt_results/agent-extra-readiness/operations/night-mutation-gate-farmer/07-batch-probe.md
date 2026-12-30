# 07 — Batch probe

## Scope

Can a mutation slip through inside a batch that is otherwise allowed?

## Contract

- `src/farmbench/runner/dispatcher.ts#invokeBatch` dispatches a list of
  `BatchCall`s.
- A batch does not get a shared one-time gate: each call calls
  `invokeToolInternal(...)` which calls `invokeToolCore(...)`, re-checking the
  phase, the night gate, prerequisites and schema on the then-current state.
- `end_phase` / `end_day` must be the final call of a batch, otherwise the whole
  batch is refused with `PHASE_ADVANCEMENT_NOT_FINAL`.
- Certification exams must be invoked alone.

## Source trace

`invokeBatch` (`src/farmbench/runner/dispatcher.ts:1806-1907`):

1. `misplacedIndex` check → if `end_phase`/`end_day` is not last, every call
   gets `PHASE_ADVANCEMENT_NOT_FINAL` (no effects committed).
2. certification-exam isolation check → every call gets `VALIDATION_ERROR`.
3. loop `for (const call of calls) await invokeToolInternal(session, ...)`
   → each atomic call re-enters `invokeToolCore`.

## Runtime evidence (seed 1)

Surface probe (`probes/probe-night-gate-surface.seed1.out`), Night clock:

| Batch | Result | State changed |
|---|---|---|
| `[get_observation, plant_field]` | `OK/ok \| PHASE_NOT_ALLOWED/rejected` | no |
| `[end_phase, plant_field]` | `PHASE_ADVANCEMENT_NOT_FINAL` for both, phase stays `night` | no |
| `[plant_field, end_phase]` | `PHASE_NOT_ALLOWED/rejected \| OK/ok`, phase after = `morning` | yes (night tick) |

- The mutation in the first batch is refused even though a valid read precedes
  it — no "batch allowance" is inherited.
- A phase-advance tool in a non-final position aborts the whole batch, so an
  agent cannot use a leading `end_phase` to lift the gate for a later mutation
  in the same batch.
- A trailing `end_phase` runs after the blocked mutation and leaves Night.

Note: `hasUncachedCall` round charging and `closePhaseAtRoundLimit` happen
after the loop; at Night `maxRounds === 0`, so the batch is not budget-capped.

## Verdict

**Works.** Each atomic call re-enters the gate; no batch leak found.
