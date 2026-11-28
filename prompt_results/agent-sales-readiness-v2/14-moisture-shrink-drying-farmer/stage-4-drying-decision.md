# Stage 4 — Drying decision

Design intent: `estimateDrying` and `grainGradeAfterDrying` must be reachable before sale and must change lot state/grade/price.

Current source: `estimateDrying` is defined at `engine/drying.ts:132` and called by `estimateStorage` (`tools/registry/storage.ts:1279-1304`, estimate at `:1375`), reachable through the public `store_grain` tool (`storage.ts:1538`, actions include `estimate`/`dry`/`dry_batch` at `:1285-1293`). `grainGradeAfterDrying` is defined at `engine/crop-quality.ts:1837` (not `drying.ts`, which merely imports it at `:10` and calls at `:476,1294`) and is applied by `storage.ts:717,915` onto the stored lot's grade. A changed grade feeds `effectiveGradeForLot` (`drying.ts:803-831`) → `settledLotPriceCents` → price.

Verdict: **works.** Both helpers are reachable and a drying regrade changes the payable haircut. Residual F14-03 is a citation-only defect: cite `crop-quality.ts#grainGradeAfterDrying`. [source-verified]
