# Stage 6: Rotation memory

Does quality carry forward from prior nitrogen and timing decisions in observable state?

## Design intent

lat.md/crops#Crop quality and rotation memory.

## Source-verified evidence

- `crop-completion.ts:1803-1823` uses `field.proteinInputs` (nitrogen rate, timing, soil N supply) via `barleyProteinPctFromNitrogen`, plus seed germination from the resolved seed lot and `stand.cumulativeQuality`.
- Results persist as `harvestReport.proteinPct`, `germinationPct`, `cumulativeDailyQuality` and lot grade (`crop-completion.ts:2250-2275`, `:2328-2330`); `src/farmbench/engine/state/foundation-seams.ts:230` documents the survival of these inputs across split fertilize passes.
- No in-memory-only flag is used at settlement — all inputs are read from persisted state.

## Verdict

WORKS — nitrogen/timing decisions are observable in the persisted harvest report the sale reads.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
