# Stage 5 — Enabling tool

Every imagery staleness alert names a callable tool; expiry rejects with `order_imagery` too. **Works.** [source-verified]

- `ImageryAlert.enablingTool` is typed `'order_imagery'` and set on every alert (`src/farmbench/engine/imagery.ts:346-354,367-377`); probe confirmed the field. [runtime-probed]
- `applyImageryPrescription` on expired reading returns `PRECONDITION_FAILED` with `{reason:'imagery reading has expired; re-order before prescribing', enablingTool:'order_imagery'}` (`imagery.ts:269-280`); without zones it names `soil_test` with `samplingMode:'precision_grid'` (`:286-300`).
- `order_imagery` is registered via `src/farmbench/tools/registry/imagery.ts:41` in `TOOL_REGISTRY`. [source-verified]

Verdict: no alert names a missing tool.
