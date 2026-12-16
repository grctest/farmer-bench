# Alias normalization and schema behavior under malformed input

Docs: `lat.md/tool-domains.md#Schema fallbacks`, `#Argument normalization`, `#Ignored argument policy`; `lat.md/error-model.md#Validation boundaries`.
Source: `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`.

## Inputs attempted

No arguments; only `action`; snake_case vs camelCase; wrong types; out-of-range numbers; unknown enums; oversized strings/arrays; duplicate keys; blank required alternatives; and comparison of `exportToolSchemas` (provider view) with dispatch acceptance.

## Observed

### Alias normalization - guarded (runtime-probed + source-verified)

`normalizeToolArgKeys` mirrors a snake_case value to its camelCase alias only when the snake value is a non-empty string or finite number and the camel value is absent, empty or mistyped. The original key is kept. It also maps `lot_id` -> `inventoryLotId` and a bare numeric `quantity` -> `quantityL` for the `water` action, otherwise `quantityKg`. Explicit camelCase strings/numbers always win. Probed output above confirms all five mirrors and zero deletions.

Because the snake key remains, a hand-written closed schema that declares only the camel spelling can still reject the call. This is a predictable rejection, not silent acceptance; generated tools use the broad migration schema that tolerates both.

### Fallback schemas - guarded

Tools without hand-written schemas get a closed fallback from `fallbackArgKeysFor`, which merges the per-tool key table with `COMMON_TOOL_ARG_KEYS` (a large published list, probed) and filters rejected caller-price keys. `toolArgSchema` gives best-effort types. Read-only tools keep identity/filter/paging keys only; mutation tools keep described arguments plus `action`/`verb`. Provider schemas are therefore narrower than the dispatch validation schema by design (`lat.md/tool-domains.md#Schema fallbacks`).

### Wrong types, ranges, enums, missing alternatives - guarded

`validateToolArgs` compiles each schema once with the shared strict Ajv instance and returns `{ok:false, issues:[{path,message}]}`. Required-argument alternatives from `withRequiredArgs` are enforced, so an empty native call to `buy_water_right`, `test_well` or `release_beneficials` fails with a named path instead of reaching a handler.

### Oversized payload - guarded

The dispatcher serializes args and rejects above `MAX_ARGS_BYTES` (64 KiB) with `PAYLOAD_TOO_LARGE` and `{bytes, limit}`; a non-serializable argument object is rejected as `VALIDATION_ERROR` (dispatcher.ts:1108-1137). `MAX_CALL_ID_CHARS` is 256.

### Duplicate keys

Duplicate JSON object keys are already collapsed by `JSON.parse` before the dispatcher sees them (last value wins) - a client-side concern, not a session one. Within the object, both alias spellings can coexist, which normalization tolerates.

### Undefined values - guarded

`hasUndefinedArg` recursively rejects `undefined` values with a structured issue, because canonical hashing cannot represent them.

## Verdict

**Guarded** with the documented double-key caveat.
