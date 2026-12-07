# Gate 3 — Progressive and bounded

Verdict: **Pass (root/cellar), partial (flower)**.

| Process | Bound | Symbol | Evidence |
|---|---|---|---|
| Root cellar decay | condition factor ≤ 2× | `rootStructureConditionFactor` (`engine/storage-logistics.ts:216`) | source-verified |
| Clamp hold | whole days 10–30 or `INVALID_CLAMP_HOLD_DAYS` | `store_root_crop` (`tools/registry/storage.ts:2333-2348`) | source-verified |
| Clamp protection | +0.1 storability to 0.95 cap, once | `protectClampLot`, `PROTECT_CLAMP_COST_CENTS` (`:150`) | source-verified |
| Frost loss | bounded pct | `rootFrostExposureLossPct` (`engine/crop-quality.ts:471`) | source-verified (symbol) |
| Flower grade | grade bands | `FLOWER_GRADES` (`engine/flower-contract.ts`) | source-verified (symbol) |

Quantities/cents are integer-settled in the root and storage paths.
