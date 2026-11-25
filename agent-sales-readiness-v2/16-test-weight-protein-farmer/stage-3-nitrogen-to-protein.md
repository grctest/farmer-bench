# Stage 3 — Nitrogen to protein

The persona's core lever is whether nitrogen applied to barley becomes a protein number that survives to the harvested lot. Current source shows the seam is live on both the fertilize and harvest paths: a field `proteinInputs` record is written when N is applied and consumed at harvest. The number does **not** flow through `harvestGrade`; it flows through the separate malting branch.

## What works

- `crop-operations.ts:272` writes `proteinPct: barleyProteinPctFromNitrogen({...})` onto the field when a fertilize order completes; `field-state.ts:152` declares the `proteinInputs` seam and `invariants-foundation.ts:109-118` validates its fields. [[lat.md/crops#Nutrients and fertilizer]]
- At harvest, `crop-completion.ts:931-952` reads `field.proteinInputs`; when `proteinPct` is absent it recomputes from N rate/timing/soil supply (`crop-completion.ts:935-943`) and feeds the result to `maltingBarleyQuality` (`:945`).
- The computed protein lands on the lot twice: `harvestReport.proteinPct` (`crop-completion.ts:1145-1147`) and a top-level `proteinPct` on `realizedQualityLot` (`:1186-1191`), which `readGrainLotQuality` reads back (`harvest.ts:448-455`).

## What is broken or missing for an AI agent

- Protein is only stored/consumed for `barley` (`crop-completion.ts:931`); the same N program on wheat/corn never writes a protein spec, so the persona must select barley to use the lever.
- If nitrogen was applied before the `proteinInputs` seam existed or via a path that does not write it, harvest falls back to `maltingFactor = 0.7`, `grade = 'feed'` (`:953-957`) with no per-lot explanation in the result data.
- `harvestGrade` does not accept protein in its signature (`harvest.ts:84-89`), so an agent reading only the grade cannot tell a high-protein lot from a low-protein one except through `saleableLots.proteinPct`.

## How to fix

Emit the protein spec and the reason for a feed fallback in the harvest work-order result data; extend harvest grade formation to include protein for all small grains, not only the malting branch.

## Evidence

- `src/farmbench/engine/crop-operations.ts:272` → `state/field-state.ts:152` → `crop-completion.ts:931-952` → `crop-quality.ts:665` → `crop-completion.ts:1145`/`:1186` — full live caller chain.
- `src/farmbench/engine/harvest.ts:84-98` (`harvestGrade` signature, no protein).
- No runtime probe (F-09). [[lat.md/crops#Crop quality and rotation memory]]
