# Gate 2 — Immediate and stateful

Verdict: **Pass (lot seam)**.

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Root harvest | root lot with `storageQuality` (storability, curing) | `applyHarvestCompletion` (`engine/crop-completion-harvest.ts`) | source-verified (symbol) |
| Root store | lot `storageStructureId`, `clampCondition`, `clampHoldDays`, `ventilationOn` | `store_root_crop` (`tools/registry/storage.ts:2442-2463`) | source-verified |
| Configure cellar | `holdingTempC`, `holdingRhPct`, `ventilationOn` | `configure_root_store` (`:2704-2716`) | source-verified |
| Protect clamp | `clampCondition: 'protected'`, storability | `protectClampPaid` (`:187-207`) | source-verified |
| Frost | lot grade/loss | `rootFrostExposureLossPct` (`engine/crop-quality.ts:471`) | source-verified (symbol) |
| Flower cut | flower lot/bunch state, grade | `flowerHarvestGrade` (`engine/flower-quality.ts:55`) | source-verified |

All are persisted state fields, not caller labels (`configure_root_store` records readings but the Night decay path prices them).
