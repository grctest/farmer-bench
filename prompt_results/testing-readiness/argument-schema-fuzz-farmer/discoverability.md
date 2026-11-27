# Discoverability

Rejections are structured and often name an enabling tool, but canonicalisation and `NOT_FOUND` mapping are incomplete.

- **R** `get_soil_report {field_id:'F-NOPE'}` → `VALIDATION_ERROR` with `data:{field:'field', reason:'field does not exist'}` (helpful reason, but not `NOT_FOUND` and no enabling tool); `manage_livestock {herd_id:'HERD-NOPE'}` → `UNKNOWN_ID`; `unknown_tool_xyz` → `UNKNOWN_TOOL`. `sell_spot` phase rejection did include `enablingTool`.
- **S** `src/farmbench/engine/observe.ts#noticeEnablingTool` maps many codes to enabling tools (for example `ENABLING_TOOL_REQUIRED → spray_field`, `CONTRACTOR_UNAVAILABLE → get_contractor_market`), but that mapping is not applied to tool envelopes. `src/farmbench/tools/tool-codes.ts#canonicalToolCode` would map the raw ids to `NOT_FOUND` but is unused by the dispatcher (see `error-stability.md`).
- **S** `lat.md/tool-domains.md#Result codes` expects canonical, discoverable rejections; finding FS-4 (High) covers both canonicalisation and the `NOT_FOUND` mapping, FS-6 (Medium) covers adding an `enablingTool` hint to unknown-entity rejections where a creation tool exists.

Verdict: rejections are informative but not yet consistently canonical or discoverable.
