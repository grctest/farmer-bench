# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the Night gate holds, or is it cosmetic?

## What works

- **source-verified** every rejected Night call is recorded in the session transcript
  (`recordTranscriptEntry`) and persisted as a `phase_resolution` record by
  `runner/session-commit.ts`, so Night rejections are auditable per attempt.
- **committed-artifact** `tests/unit/runner/dispatcher.test.ts:401-420` inspects the persisted
  Night log payload, and `tests/unit/runner/dry-run-safety.test.ts` proves dry runs never mutate
  farm state (but not at Night).
- **source-verified** the gate is enforced on the same code path used by the season runner
  (`invokeTool`/`invokeBatch` → `invokeToolInternal`), so a 365-day run exercises it 365 times.

## Gaps

- No committed test asserts Night-specific behavior for dry run (the documented exemption) or
  for a mutating tool rejection. The gate is covered indirectly by dispatcher transcripts.

## Fix

- Add `tests/unit/runner/night-gate.test.ts`: at Night, `store_grain` is `PHASE_NOT_ALLOWED`,
  `get_observation` succeeds, `store_grain { dry_run: true }` previews with unchanged
  `stateHash`, `end_phase` advances, and a batch re-checks each item.
