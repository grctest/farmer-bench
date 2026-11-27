# Schema coverage

Provider schemas are closed for all tools; dispatch schemas for generated tools are still permissive.

- **S** `src/farmbench/tools/registry.ts#exportToolSchemas` builds provider schemas via `#fallbackInputSchema` with `additionalProperties:false` and typed properties from `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`; `#validationSchemaFor` builds a separate permissive schema (`additionalProperties` only when `closed=true`, declared properties `{}`), assigned as `validationInputSchema` to generated tools. `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) prefers `validationInputSchema ?? inputSchema` (`:54`).
- **R** `exportToolSchemas()` → 502 tools / 502 closed provider schemas; `TOOL_REGISTRY` has 502 entries; `get_observation` provider schema declares 490 properties with `additionalProperties:false`, but its `validationInputSchema.additionalProperties` is `undefined`. `validateToolArgs(getObservationTool,{totally_unknown_key:1})` → `{ok:true}`; `{zones:['x']}` → `{ok:true}`; `{}` → `{ok:true}`.
- **R** at dispatch, `invokeTool(session,'get_observation',{totally_unknown_key:1})` and a 3,000-element `zones` array both returned successful observations; unknown keys/oversized optional arrays are silently accepted on that tool.
- **S** 13 high-value tools still get closed schemas via `#REQUIRED_TOOL_ARGS`/`withRequiredArgs`; hand-written schemas (`get_fields`, `get_inventory`, `get_work_orders`, `get_notices`, `project_cash_flow`, etc.) enforce types and bounds. Finding FS-1 (High): reuse the closed per-tool schema for `validationInputSchema` on generated tools.

Verdict: provider-facing contract is closed; dispatch boundary is not — malformed input can reach handlers on generated tools.
