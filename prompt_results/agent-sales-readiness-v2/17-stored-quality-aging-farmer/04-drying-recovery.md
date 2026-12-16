# Stage 4 — Drying recovery

**Question:** check `grainGradeAfterDrying`; does drying restore grade and
therefore price?

## What the source shows

- `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying(grade, moisture, safeMax)`
  regrades `high moisture` lots: `US No. 1` inside the catalog safe band, else
  `US No. 2` at ≤15%, `US No. 3` at ≤18%, otherwise unchanged. Other grades pass
  through.
- Live callers: `src/farmbench/engine/drying.ts#dryGrainLot`,
  `drying.ts` aeration path, `tools/registry/storage.ts` preview/actual and
  `src/farmbench/engine/automation-effects.ts` (robotic dryer Night).
- `dryGrainLot` resets the loss share, moves the moisture copy, restarts the
  aging clock and drops stale aeration equilibrium, so drying both restores grade
  and slows future decay.
- It cannot raise a lot above its current grade class: it only fixes the
  `high moisture` label.

## Verdict

**Works with a bound (F2, Low).** Drying recovers a moisture-driven grade but
does not undo storage-aged downgrades (`US No. 2` stays `US No. 2`). That is
intentional and should be explicit to the agent.

## Evidence

Source-verified: `engine/crop-quality.ts#grainGradeAfterDrying`,
`engine/drying.ts#dryGrainLot`.
