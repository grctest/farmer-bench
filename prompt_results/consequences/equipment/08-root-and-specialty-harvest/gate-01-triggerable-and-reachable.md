# Gate 1 — Triggerable and reachable

Verdict: **Pass (catalog + core tools), partial on specialist failure paths.**

| Path | Public action | Handler / symbol | Evidence |
|---|---|---|---|
| Potato/sugar-beet harvest | harvest work order | `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts`) | source-verified (symbol) |
| Stone/bruise | harvest on stony ground | `stoneBruiseDockagePct` (`engine/soil-grading.ts`) | source-verified (symbol) |
| Frost/holding | weather + holding window | `rootFrostExposureLossPct` (`engine/crop-quality.ts:471`), `rootHoldingWindowStatus` | source-verified |
| Potato cure/blight | harvest + cure | `potatoCureOutcome`, `potatoBlightQuality` (`engine/crop-quality.ts`) | source-verified (symbols) |
| Sugar-beet grade | measured quality | `sugarBeetGradeForMeasuredQuality` (`engine/crop-quality.ts`) | source-verified (symbol) |
| Flower cut | `harvest`/`cut_flowers` | `flowerCutWindowAllows` (`engine/flower-contract.ts:113`), `flowerHarvestGrade` (`engine/flower-quality.ts:55`) | source-verified |
| Root storage | `store_root_crop` | `tools/registry/storage.ts:2204` | source-verified |
| Clamp protection | `manage_storage protect_clamp` | `protectClampPaid` (`tools/registry/storage.ts:159`) | source-verified |

Specialist implement breakdown and the fire/spill seams were not traced end-to-end (not re-probed).
