# Stage 7 - Batch probe

Can a mutation slip through inside a batch that is otherwise allowed?

## What works

- **Every atomic call re-enters the gate.** `invokeBatch` loops `invokeToolInternal` per call (`src/farmbench/runner/dispatcher.ts:1728-1765`), which goes through `invokeToolCore` and therefore the Night check (`:1008-1015,1164-1184`). A batch cannot inherit a one-time check.
- **A failed call rolls the batch back.** On the first non-OK result the session mutable state is restored from the pre-batch snapshot (`src/farmbench/runner/dispatcher.ts:1748-1756`; `src/farmbench/runner/session-snapshot.ts`), earlier results are rewritten to `ok: false` with `reason: 'ROLLED_BACK'` (`:1800-1810`), and store writes are content-addressed so retries converge (`appendDayLogImpl` dedupes identical rows, `src/farmbench/persistence/run-store.ts:1213-1235`).
- **Phase-advancing calls are constrained.** `end_phase`/`end_day` must be the last call (`PHASE_ADVANCEMENT_NOT_FINAL`, `src/farmbench/runner/dispatcher.ts:1689-1700`), and certification exams must be alone (`:1704-1713`).
- A Night batch that starts with a mutation and ends with `end_phase` cannot slip: the mutation is rejected, the batch rolls back, and `end_phase` never runs (the agent must retry `end_phase` alone). A Night batch of reads plus a final `end_phase` works.

## What is broken or missing

- **Adjacent observation (not counted in this lens' tally): `advance_one_day` is not covered by the final-call rule.** The check only names `end_phase`/`end_day` (`src/farmbench/runner/dispatcher.ts:1690-1693`), so a batch `[advance_one_day, end_phase]` can advance a day and then act. Combined with the sleep clamp (`clampSleepToHorizon` -> `Math.max(1, remaining)`, `:838-850`), a batch `[advance_one_day, end_phase {wake_in_days: n}]` on the last season day can advance past the attempt horizon, because the `end_phase` horizon hold is skipped whenever `wake_in_days` is present (`:1322-1333`). This is a clock-ordering gap rather than a Night mutation slip - `advance_one_day` is `M/A/E` and unavailable at Night (`src/farmbench/tools/registry/labor.ts:879-892`).

## How to fix

- Include `advance_one_day` in the final-call rule (or forbid combining it with `end_phase`/`end_day` in one batch), and apply the horizon check to sleep requests (see prompt 01, `FB-01-01`).

## Evidence

- `src/farmbench/runner/dispatcher.ts:1008-1015,1164-1184,1322-1333,1689-1699,1728-1810`; `src/farmbench/runner/session-snapshot.ts`; `src/farmbench/persistence/run-store.ts:1213-1235`; `src/farmbench/tools/registry/labor.ts:879-892`.
- `lat.md/simulation.md#Phase clock`; `lat.md/tool-domains.md#Dry run`.
- Runtime: not re-probed.
