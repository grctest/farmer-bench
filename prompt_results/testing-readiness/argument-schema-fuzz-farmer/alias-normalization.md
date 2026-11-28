# Alias normalization

Checks snake_case/camelCase id aliases normalize before validation and handlers.

## Documented intent
- `lat.md/tool-domains.md#Argument normalization`: id aliases normalize before handlers; duplicate keys must not fail validation.

## Current source / runtime
- `TOOL_ARG_ALIASES` includes `field_id → fieldId` etc. `[source-verified]` (`tools/registry-types.ts:242–247`).
- `invokeToolCore` validates raw args at `:1221` and normalizes at `:1439` — normalization is downstream of validation. `[source-verified]`.
- `binId`/`bin_id` appear in generated fallback schemas but **not** in `TOOL_ARG_ALIASES`; `[runtime-probed]` `store_grain{binId:'B-001', lotId:'NOPE'}` → `VALIDATION_ERROR` ("must NOT have additional properties"). `[source-verified]`, `[runtime-probed]`.

## Findings
- **FS-2 (still open, Medium):** a new alias pair missing from `ALL_TOOL_ARG_KEYS` fails closed-schema validation before normalization. `[source-verified]`
- **FS-3 (still open, Low):** advertised `binId` alias ignored — now rejected at validation rather than handler. `[runtime-probed]`

## Verdict
Existing aliases: **pass**. Ordering and advertised-but-missing aliases: **gap**.
