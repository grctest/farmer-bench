# Stage 6 — Rotation memory

Question: does quality carry forward from prior nitrogen and timing decisions in observable state?

## What works

- **source-verified** The field's `proteinInputs` (nitrogen rate, timing, soil N supply) persist on the field state and are read at harvest to derive protein (`crop-completion-harvest.ts:975-990`; seam comment `foundation-seams.ts:255`).
- **source-verified** `barleyProteinPctFromNitrogen` maps the N program to protein, so over-feeding fails the malting band and the lot is stamped feed (`crop-completion-harvest.ts:990-1010`).
- **source-verified** The split fertilize passes preserve `proteinInputs` across the season (seam comment).

## What is missing for an agent

- **source-verified** There is no multi-year rotation memory: the protein program is per-field-season, and nothing reads the previous crop or previous barley protein into this year's quality.
- **source-verified** The agent cannot see the projected protein before harvest; `proteinInputs` is engine state, not a published readout with a band projection.

Fix: publish the protein projection and band position at fertilize time, and (if rotation is intended) carry a prior-year protein/rotation term.
