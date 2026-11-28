# Step 1 — Authority inventory

Evidence: **[SRC]**.

| Contract | Declaring owner | Notes |
|---|---|---|
| Tool arguments (dispatch) | `src/farmbench/runner/tool-validation.ts#validateToolArgs:54` — compiles schemas from `registry.ts#validationSchemaFor` | Now closed at `registry.ts:614,622` |
| Tool arguments (provider projection) | `src/farmbench/tools/registry.ts#exportToolSchemas`, `#fallbackInputSchema:256-269` | `additionalProperties: false` |
| Shared key catalog | `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:655`, `#fallbackArgKeysFor:881` | Feeds both aggregations |
| Catalog values | `src/farmbench/catalog/validate.ts#validateCatalogValue` | One `sharedAjv` (`:18`) |
| Persisted JSON | `src/farmbench/persistence/persisted-json.ts#parsePersistedState:82-139` | Hand-written, unchecked cast (finding 2) |
| State shape | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | Semantic owner, kept after parse |
| Result codes | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | Literal-code drift found at runtime (finding 1) |

The priority finding from the prior audit (dispatch/provider key-set divergence) is closed. [SRC] + [RT]
