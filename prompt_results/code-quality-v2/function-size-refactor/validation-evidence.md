# Validation evidence — function-size refactor

Captured 2026-11-28:

```
$ node [faithful reimplementation of scripts/check-function-length.ts]
FILES=618 OVER_800=12
  1193 crop-completion.ts#applyHarvestCompletion (line 1438)
  1072 registry/machinery.ts <anonymous> (line 2024)
  1022 registry-work-order-activation.ts#activateOperationWorkOrder (line 129)
   950 registry-livestock-sales.ts#sellLivestockProduct (line 356)
   885/877 agronomy.ts createAgronomySystem / <anonymous>
   878/828 livestock-tick.ts advanceHerdForTick / <anonymous>
   859/846 bees.ts createApiarySystem / <anonymous>
   848 registry-work-order-planting.ts#createPlantingWorkOrder
   807 registry-livestock.ts#collectLivestock

$ node_modules/.bin/lat check
All checks passed in 31.7s   (exit 0)

$ node_modules/.bin/tsc --noEmit
(exit 0)

$ node_modules/.bin/biome check src tests scripts
Checked 1513 files in 4s. No fixes applied. Found 478 warnings. Found 3 infos. (exit 0)

$ command -v bun
(not found)
```

No `bun run function-size`, `bun run check`, golden or reference-year output exists (no `bun`). The function list above is a runtime-probed reimplementation, not a canonical gate run. [runtime-probed]
