# Schema coverage

Checks that provider-visible schemas and dispatch validation agree, and that tools are not reduced to a bare `['action']` surface.

## Documented intent
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tools.md`, `lat.md/tool-catalog.md`: closed fallback schemas for tools without hand-written schemas.

## Current source / runtime
- `TOOL_REGISTRY.length === 502`; generated tools get `inputSchema = fallbackInputSchema(...)` (closed, `additionalProperties:false`) and `validationInputSchema = validationSchemaFor(domain, true)`. `[source-verified]` (`tools/registry.ts:256–270,590–630`), `[runtime-probed]` (502).
- `toolArgSchema` returns `{}` for any key without a typed rule (e.g. `crop`, `zones`), so both provider and dispatch schemas accept any type for those keys. `[source-verified]` (`input-schema-fallbacks.ts:1256–1271`), `[runtime-probed]` `get_observation{crop:Array(3000).fill('x')}` → `OK`.
- `[runtime-probed]` `get_observation{totally_unknown_key:1}` → `VALIDATION_ERROR` ("must NOT have additional properties") — the earlier "unknown keys accepted" claim is **fixed**.

## Finding
- **FS-1′ (still open, Medium):** many declared argument keys have unbounded `{}` property schemas in both views; wrong types for those keys are accepted. `[source-verified]`, `[runtime-probed]`
  - Earlier framing (permissive dispatch vs closed provider for unknown keys) is **resolved**.

## Verdict
Unknown-key rejection: **pass (now fixed)**. Typed coverage: **gap**.
