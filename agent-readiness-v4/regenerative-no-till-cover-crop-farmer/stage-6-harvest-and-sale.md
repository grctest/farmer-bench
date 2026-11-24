# Stage 6 — Harvest and sale (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.6 asks for `harvest_field`, grade/yield effects from rotation and amendments, drying/storage and `sell_spot`, with real settlement rather than notice-only results.

## Current state

**Works (source-verified, runtime not re-probed).** Rotation and zone effects reach quality: the zoned rotation penalty is multiplied into `managementQuality` (`src/farmbench/engine/agronomy.ts` zone-rotation path, v3 RN-8), and harvest yield is computed from potential and the season quality index (CHANGELOG; `src/farmbench/engine/crop-completion.ts:500-549` prices planting timing and seed quality into the stand). The scripted driver now dries, delivers and sells with `sell_spot` before sale (v3 RN-15; `src/farmbench/runner/scripted.ts`), and the committed reference records `harvestedCropLots: 1` with positive profit on seeds 2–3 (seed 1 unprofitable) (`docs/reference/scripted-year-baseline.json:14-44`). `settle_elevator`/`sell_spot` settlement is live.

**Broken/missing.** No money defect remains for the crop-sale path. RN-9's advisory budget still means the agent cannot trust the pre-season margin estimate, but that is a planning-tool issue rather than a settlement failure.

## Fix

None for settlement. If persona-specific economics matter, publish a regenerative reference band (RN-3 residual).

## Verdict

Harvest and sale are exposed, reachable and correctly settled in the current tree.
