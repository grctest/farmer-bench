# Findings and fixes — argument / schema fuzz farmer

Severity: **High** = provider/dispatch contract mismatch or unreliable error identity; **Medium** = latent regression or discoverability gap; **Low** = hygiene/type caveat. All fixes are proposals only; no code, schema or fixture was changed.

## High

### FS-1 — Generated tools have closed provider schemas but permissive dispatch schemas
`src/farmbench/tools/registry.ts#validationSchemaFor` builds permissive `validationInputSchema` objects (`additionalProperties:false` only when `closed=true`, property schemas `{}`), while `#exportToolSchemas`/`#fallbackInputSchema` publish closed typed schemas. **R:** 502 tools / 502 closed provider schemas; `get_observation` has 490 provider properties yet its dispatch schema accepts `{totally_unknown_key:1}`, `{zones:['x']}` and a 3,000-element array, returning `OK`. **Fix:** set `validationInputSchema = fallbackInputSchema(name, domain)` for generated tools and layer `#withRequiredArgs` constraints on top; add a parity suite asserting unknown keys and wrong-typed declared keys produce `VALIDATION_ERROR` for every tool. Update `lat.md/tool-domains.md#Schema fallbacks` to distinguish the two views.

### FS-4 — `canonicalToolCode` is never applied at the dispatch seam
`src/farmbench/tools/tool-codes.ts#canonicalToolCode` is referenced only inside its own file (`:16`,`:897`); dispatcher envelopes use raw handler codes. **R:** `canonicalToolCode('UNKNOWN_ID')='NOT_FOUND'`, but dispatch returned `UNKNOWN_ID`, `UNKNOWN_TOOL`, `VALIDATION_ERROR` for bad entity ids. **Fix:** call `canonicalToolCode` in both envelope paths before `toolStatusForCode`/`requireToolResultCode`; add contract tests for the published alias map. Keep raw codes in `data.rawCode` if compatibility matters.

## Medium

### FS-2 — Alias normalization occurs after validation
`dispatcher.ts#invokeToolCore` validates raw args (`:1061`) and normalizes at `:1135`; a new `TOOL_ARG_ALIASES` pair missing from `ALL_TOOL_ARG_KEYS` would fail closed-schema validation before normalization. **Fix:** normalize once, validate the normalized value, pass it to the handler, keep the idempotency key on the original args; add a module-load assertion covering both sides of every alias.

### FS-6 — Unknown-entity rejections lack `NOT_FOUND`/enabling hints
`get_soil_report{bad field}` → `VALIDATION_ERROR` (reason only); `manage_livestock{bad herd}` → `UNKNOWN_ID`; no enabling tool. **Fix:** map unknown-entity codes to `NOT_FOUND` (FS-4) and add `enablingTool` where a creation tool exists (`create_field`/`buy_livestock`), reusing `observe.ts#noticeEnablingTool` as the single map.

## Low

### FS-3 — Advertised `binId`/`bin_id` aliases are ignored by `store_grain`
`input-schema-fallbacks.ts` advertises them on generated schemas but `tools/registry/storage.ts:1011` reads only `structureId`; the call fails with `VALIDATION_ERROR` echoing an empty `structureId`. **Fix:** add `binId → structureId` aliases or read both in the handler.

### FS-5 — Failed envelope intersects `TData` instead of `Partial<TData>`
`dispatcher.ts:264–268` types failures as `TData & ToolFailureData`. **Fix:** document or change to `ToolFailureData & Partial<TData>` with a type-level test.

## What held

502 registered/provider-visible tools with no duplicates or placeholders; typed hand-written schemas enforcing enums, minimums/maximums and `additionalProperties:false`; wrong-type and string-money rejections with structured issues (`R`); no crashes, harness faults or half-applied mutations; `ok`-consistent narrowing guards; phase/availability gating with `enablingTool` on `PHASE_NOT_ALLOWED`; 3-strike locks and 64 KiB argument bound intact. **Stale:** earlier F2 claim that `canonicalToolCode` is entirely absent — it exists and works as a helper; only its dispatcher wiring is missing.
