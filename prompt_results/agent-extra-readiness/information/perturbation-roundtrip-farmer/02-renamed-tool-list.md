# Stage 2 — Renamed tool list

Question: does `perturbedToolList` give the model consistent renamed names for the phase's tools?

## What works

- `perturbedToolName` appends the profile suffix (`_v2` for `renamed`) and `perturbedToolList` maps it over the supplied names in stable order (source-verified, lines 107–140).
- `canonicalToolName` is the exact inverse: it strips the suffix only when the name ends with it and is longer than it, so a canonical name is never mangled for the other profiles.
- `perturbedToolList` is also used by `src/farmbench/runner/play.ts` (line 132) for the interactive surface.

## What is broken or missing

- The rename is name-only: argument field names and enum labels are not renamed, so "renamed-tool/label perturbation" is only half implemented (F2).
- Two names differing only after stripping would collide; no canonical tool ends in `_v2`, so this is safe today but unasserted (low).

## Evidence

- Source-verified: `perturbation.ts` lines 107–140; `play.ts` line 132.
