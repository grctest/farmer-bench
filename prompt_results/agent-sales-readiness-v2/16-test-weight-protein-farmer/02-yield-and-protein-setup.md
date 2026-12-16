# Stage 2 — Yield and protein setup

**Question:** trace `yieldPotential` and nitrogen supply into the season's quality
outlook.

## What the source shows

- `src/farmbench/engine/yield.ts#yieldPotential` is the pre-stress ceiling:
  catalog maximum yield × soil-class, planting-fitness, seed-quality and
  population multipliers. It carries no protein or quality term.
- `src/farmbench/engine/yield.ts#biologicalYield` folds the stand's accumulated
  daily quality product onto that potential, so quality enters yield after the
  potential, not inside it.
- Nitrogen supply reaches protein at harvest through the recorded protein inputs
  (`field.proteinInputs`) in `crop-completion-harvest.ts`, not through
  `yieldPotential`.
- The season's quality outlook is published through the field explain block and the crop guide.

## Verdict

**Works with a naming caveat (F2).** `yieldPotential` is deliberately
quality-blind; quality and protein are applied by separate authorities. An agent
that reads only `yieldPotential` would miss the protein channel.

## Evidence

Source-verified: `engine/yield.ts#yieldPotential`, `#biologicalYield`,
`engine/crop-completion-harvest.ts`.
