# Step 1 — Inventory entry points

All four documented trust boundaries exist. The generated-tool schema is now closed, which introduced a key-catalog regression.

## Evidence

- **source-verified:** catalog — `src/farmbench/catalog/validate.ts#validateCatalogValue` uses a single strict Ajv instance; `src/farmbench/catalog/loader.ts#loadCatalogBundle` validates on load. `bun run catalog` EXIT=0.
- **source-verified:** tool args — `src/farmbench/runner/tool-validation.ts#validateToolArgs` returns `{ok, issues}`; `src/farmbench/runner/dispatcher.ts:1203-1223` rejects before any handler runs.
- **source-verified:** provider payloads — `src/farmbench/providers/prompt.ts:693-733` shape-checks JSON, object entries, non-empty `name` and object `args`; full schema validation happens at dispatch.
- **source-verified:** persisted reads — `src/farmbench/persistence/persisted-json.ts:82-137` checks load-bearing shape and ends with `return value as FarmState`.
- **source-verified:** `src/farmbench/tools/registry.ts:608-630` now always passes `validationSchemaFor(wrapped.domain, true)` (closed) for generated tools; `:824-830` documents "Every non-placeholder tool now has a closed schema". The previous open-schema finding is **resolved in source**.

## Proposed work

Close the key-catalog gap (V1) before relying on the new closed schema; see the matrix.
