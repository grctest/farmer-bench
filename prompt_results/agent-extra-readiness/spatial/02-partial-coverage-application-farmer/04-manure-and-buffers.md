# Stage 4 — Manure and buffers

Question: does `applyManureToZones` keep setbacks from being spread on a partial pass, and is `bufferMaskBlocked` enforced per cell?

## Source-verified enforcement

`src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones:1001-...`:

- `coverageCappedRate(input.manureKg, input.workedFraction)` at `:1029` caps partial-pass mass;
- `calculateManureNutrients` converts mass to N/P/K using the calibrated profile bands (`:1030-1039`);
- `manureSetbackCheck` at `:1040-1050` derives `efficacyFactor` and `setbackBreach` from caller-supplied water/well/house distances;
- `manureIncorporationTiming` and the winter ban further scale efficacy (`:1051-1059`);
- the return record includes `setbackBreach`, `winterBan` and `efficacyFactor` (`:1024-1026`).

Live caller: `crop-zone-commit.ts:115` (`applyManureToZones`) for grazing/manure settlement; `grazing.ts:523-631` builds a matching input but does **not** call the helper (`src/farmbench/engine/grazing.ts` comments).

`bufferMaskBlocked` (`:989-996`) is a tiny pure predicate (`distance < bufferM`), and a repo-wide grep found **no caller** in `src/farmbench`. This is F3.

## Runtime probe [runtime-probed]

`pure.ts`: `bufferMaskBlocked(20, 30) = true`, `bufferMaskBlocked(40, 30) = false` — the predicate works in isolation but is never invoked by a production path. The runtime manure probe was not driven through a tool; setback behavior is source-verified.

## What works / what is broken

Setbacks are enforced **economically**, not geometrically: a breach reduces efficacy and is reported as a breach (`lat.md/environmental-systems.md#Manure application` describes "free will with fines"). That is consistent with the docs. The defect is the published per-cell buffer mask being unwired, so a partial pass cannot be masked cell-by-cell against a setback; only zone-level efficacy changes.

## Fix

Call `bufferMaskBlocked` from `applyManureToZones`/`crop-zone-commit` for each target zone using field geometry, and record masked zones in the application log; or remove the helper and document that setbacks are efficacy-only. Add a seeded test asserting a setback zone receives no manure N credit.
