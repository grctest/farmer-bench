# Step 1 — Authority inventory

| Contract | Declaring owner (source-verified) | Status |
|---|---|---|
| Ajv strict options | `src/farmbench/catalog/validate.ts#sharedAjv` — the **only** `new Ajv(...)` in the project (`{ allErrors: true, strict: true }`) | Single owner |
| Catalog values | `catalog/validate.ts#validateCatalogValue` → `sharedAjv.compile` | Single owner |
| Tool arguments at dispatch | `runner/tool-validation.ts#validateToolArgs` → `sharedAjv.compile(tool.validationInputSchema ?? tool.inputSchema)` | Compile path shared; schema source split |
| Provider-visible schemas | `tools/registry.ts#exportToolSchemas` (cached `SCHEMA_CACHE`) | Projection of registry, but closedness differs |
| Generated argument keys | `tools/registry.ts#VALIDATION_ARG_KEYS` (lines 418-432) + `TOOL_ARG_KEYS_BY_NAME`, `REQUIRED_TOOL_ARGS`, `CONDITIONAL_REQUIRED_TOOL_ARGS`, `REQUIRED_ARG_EXTRAS` | Multiple lists in one file |
| Fallback argument keys | `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 881) | Second key authority |
| Result codes | `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `BOUNDARY_RESULT_CODES`, `TOOL_RESULT_CODES`, `LEGACY_TOOL_CODE_ALIASES` | Multiple lists, reconciled by `requireToolResultCode` / `isKnownToolCode` and a passing test |
| Persisted JSON | `persistence/persisted-json.ts#parsePersistedState` (hand-written record/array/number checks) | Separate from Ajv |
| State shape | `engine/state/invariants.ts#assertStateInvariants` | Applied by `runTick` and on persisted reads (per `lat.md/code-quality-improvements.md#Error handling and trust boundaries`) |

## Canonical choice

`sharedAjv` is the correct authority for schema validation: it is used by catalog loaders, tool-arg dispatch, and sealed-result validation. The drift is not in Ajv options; it is in *which schema object* each boundary compiles and in the hand-written persisted-state key list.
