# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that perturbation is
view-only, or is the mechanic cosmetic?

No 365-day run was performed (batch rules forbid dispatcher probes and source-only
audits must not run the app); every runtime statement is *not re-probed*.

## What the source supports

- **Determinism**: noise is derived from `canonicalHash` over the level, date,
  phase, tick, seed and record key (`src/farmbench/runner/observability.ts:72-95`),
  so the same observation/level/seed/clock reproduces the same view. The module
  header states this contract (`:1-8`).
- **View-only**: the transforms neither receive nor return `FarmState`, and the
  dispatcher applies them after read-only handlers only
  (`src/farmbench/runner/dispatcher-transcript.ts:64-100`).
- **Observable**: non-full views attach `observability: { level, notes,
  reportKey }` (`observability.ts:202-209,231-238,266-273,462-465`), and the
  prompt reports critical alerts dropped by the projection with their enabling
  tools (`src/farmbench/providers/prompt.ts:538-...`).
- **Not cosmetic**: the transforms actually change readings, hide records and
  rescale values - they are not a no-op.

## What cannot be evidenced from source

- That a 365-day season under each level yields the same settlement: argued from
  the read-only application boundary, not observed.
- That the delayed view is truly as-of-yesterday and the missing view is
  count-consistent: the source shows it is not (FL-01..FL-04), so a season run
  would produce counter-evidence, not confirmation.

## Verdict

**Perturbation is real and deterministic, but "view-only and faithful" is only
half evidenced: view-only yes, faithful no.**
