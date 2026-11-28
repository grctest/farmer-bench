# Stage 4 — Cooling and packing quality preservation

Verifies cool/pack uses persisted temperature/RH and preserves grade.

| Claim | Evidence | Class |
|---|---|---|
| Cooling tool with catalog conditions | `tools/registry/storage.ts#holdFlowers:1034-1130` derives `holdingTempC`/`holdingRhPct` from grain-handling `safe_storage_*` ranges (4°C/92% fallback), ignores caller temp/RH/grade | source-verified |
| Decay reads persisted conditions | `engine/crop-quality.ts:1040-1049` passes `holdingTempC`/`holdingRhPct` to `advanceFlowerQuality` — cool lot keeps grade, warm lot downgrades monotonically (`flower-quality.ts:134-179`) | source-verified |
| No free cull→a upgrade | `advanceFlowerQuality` only moves index downward (`Math.max(index, …)` / sets cull) | source-verified |
| Grading line does not stamp conditions | `processHarvestLot:488-505` writes no `holdingTempC`/`holdingRhPct`; preservation requires separate `hold_flowers` — FG-02 | source-verified |

**Trace:** `hold_flowers` → `storageQuality.holdingTempC/holdingRhPct` → Night `advanceStoredCropQuality` → `advanceFlowerQuality` → persisted grade/value → sale price.
**Verdict:** PARTIAL — FG-02: cool/pack is reachable but not bound to the line.
